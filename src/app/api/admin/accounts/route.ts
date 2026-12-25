import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, ne, sql } from "drizzle-orm";
import { requireSuperAdmin, getAdminSession, hashPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

// Comptes du personnel créés par l'administrateur principal
// (Agent Administratif, Caissier/Financier, Admin). Réservé au super-admin.

const STAFF_ROLES = ["admin", "agent", "financier"] as const;
type StaffRole = (typeof STAFF_ROLES)[number];

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function ensureAccountsColumns() {
  await db.execute(sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE`);
}

function publicAccount(u: typeof users.$inferSelect) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    isActive: u.isActive !== false,
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt,
  };
}

export async function GET() {
  const denied = await requireSuperAdmin();
  if (denied) return denied;
  try {
    await ensureAccountsColumns();
    const rows = await db
      .select()
      .from(users)
      .where(ne(users.role, "etudiant"))
      .orderBy(users.id);
    return NextResponse.json(rows.map(publicAccount));
  } catch (error) {
    console.error("GET /api/admin/accounts error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireSuperAdmin();
  if (denied) return denied;
  try {
    await ensureAccountsColumns();
    const body = await req.json().catch(() => ({}));
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim() || null;
    const password = String(body.password || "");
    const role = String(body.role || "agent").trim() as StaffRole;

    if (!name || !isValidEmail(email)) {
      return NextResponse.json({ error: "Nom et email (identifiant) valides requis" }, { status: 400 });
    }
    if (!STAFF_ROLES.includes(role)) {
      return NextResponse.json({ error: "Rôle invalide (agent, financier ou admin)" }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Mot de passe trop court (8 caractères minimum)" }, { status: 400 });
    }

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      return NextResponse.json({ error: "Un compte avec cet email existe déjà" }, { status: 409 });
    }

    const [created] = await db
      .insert(users)
      .values({ name, email, phone, role, passwordHash: hashPassword(password), isActive: true })
      .returning();

    const session = await getAdminSession();
    void logAudit({
      actor: session?.name || "Super-admin",
      action: "create_staff_account",
      targetType: "admin_account",
      targetId: created.id,
      details: `${name} <${email}> (${role})`,
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    });

    return NextResponse.json({ success: true, account: publicAccount(created) }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/accounts error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PATCH : activer/désactiver, réinitialiser le mot de passe, changer le rôle ou les coordonnées.
export async function PATCH(req: NextRequest) {
  const denied = await requireSuperAdmin();
  if (denied) return denied;
  try {
    await ensureAccountsColumns();
    const body = await req.json().catch(() => ({}));
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "id du compte requis" }, { status: 400 });
    }

    const patch: Record<string, unknown> = {};
    if (body.isActive !== undefined) patch.isActive = Boolean(body.isActive);
    if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim();
    if (typeof body.phone === "string") patch.phone = body.phone.trim() || null;
    if (body.role !== undefined) {
      const role = String(body.role).trim() as StaffRole;
      if (!STAFF_ROLES.includes(role)) {
        return NextResponse.json({ error: "Rôle invalide (agent, financier ou admin)" }, { status: 400 });
      }
      patch.role = role;
    }
    if (body.password !== undefined) {
      const password = String(body.password);
      if (password.length < 8) {
        return NextResponse.json({ error: "Mot de passe trop court (8 caractères minimum)" }, { status: 400 });
      }
      patch.passwordHash = hashPassword(password);
    }
    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ error: "Aucune modification" }, { status: 400 });
    }

    const [updated] = await db.update(users).set(patch).where(eq(users.id, id)).returning();
    if (!updated) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });

    const session = await getAdminSession();
    void logAudit({
      actor: session?.name || "Super-admin",
      action: "update_staff_account",
      targetType: "admin_account",
      targetId: id,
      details: JSON.stringify({ isActive: patch.isActive, role: patch.role, passwordReset: patch.passwordHash !== undefined }),
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    });

    return NextResponse.json({ success: true, account: publicAccount(updated) });
  } catch (error) {
    console.error("PATCH /api/admin/accounts error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireSuperAdmin();
  if (denied) return denied;
  try {
    const id = Number(new URL(req.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "id du compte requis" }, { status: 400 });
    }
    const session = await getAdminSession();
    if (session && session.userId === id) {
      return NextResponse.json({ error: "Vous ne pouvez pas supprimer votre propre compte" }, { status: 400 });
    }
    const [deleted] = await db.delete(users).where(eq(users.id, id)).returning();
    if (!deleted) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });

    void logAudit({
      actor: session?.name || "Super-admin",
      action: "delete_staff_account",
      targetType: "admin_account",
      targetId: id,
      details: `${deleted.name} <${deleted.email}> (${deleted.role})`,
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/accounts error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
