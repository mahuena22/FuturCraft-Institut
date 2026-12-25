import { NextRequest, NextResponse } from "next/server";
import { authenticate, authenticateStaff, verifyPassword, SESSION_COOKIE_NAME, SESSION_MAX_AGE, getAdminName } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import {
  recordAttempt,
  resetAttempts,
  tooManyAttempts,
  rateLimitKey,
  getClientIp,
} from "@/lib/rate-limit";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const password = typeof body?.password === "string" ? body.password : "";
    // Identifiant dédié (email) d'un compte personnel créé par le super-admin
    // (ex. Agent Administratif). Vide = administrateur principal (ADMIN_PASSWORD).
    const identifier = String(body?.identifier || body?.email || "").trim().toLowerCase();
    const key = rateLimitKey(getClientIp(req), "admin");

    const limit = await tooManyAttempts(key);
    if (limit.blocked) {
      return NextResponse.json(
        {
          error:
            "Trop de tentatives. Compte temporairement bloqué. Réessayez plus tard.",
          retryAfter: limit.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSeconds) },
        }
      );
    }

    // 1) Compte personnel (agent / financier / admin) identifié par son email.
    //    Toute erreur base de données retombe sur l'accès super-admin ci-dessous
    //    pour ne jamais verrouiller l'administrateur principal.
    let result: ReturnType<typeof authenticate> | null = null;
    if (identifier) {
      try {
        const [account] = await db
          .select()
          .from(users)
          .where(eq(users.email, identifier))
          .limit(1);
        if (account && account.isActive !== false && verifyPassword(password, account.passwordHash)) {
          result = authenticateStaff({
            id: account.id,
            name: account.name,
            role: account.role,
          });
        }
      } catch (e) {
        console.error("POST /api/admin/login: recherche de compte personnel échouée, repli super-admin:", e);
      }
    }

    // 2) Administrateur principal (mot de passe configuré par variable d'environnement).
    if (!result?.ok) {
      result = authenticate(password);
    }

    if (!result.ok || !result.cookie) {
      await recordAttempt(key);
      void logAudit({
        actor: "Inconnu",
        action: "admin_login_failed",
        targetType: "session",
        details: identifier ? `Échec de connexion admin (identifiant : ${identifier})` : "Tentative de connexion admin échouée",
        ip: getClientIp(req),
      });
      return NextResponse.json({ error: "Identifiant ou mot de passe incorrect" }, { status: 401 });
    }

    await resetAttempts(key);

    void logAudit({
      actor: result.name || getAdminName(),
      action: "admin_login",
      targetType: "session",
      details: `Connexion à la console d'administration (${result.role || "super_admin"})`,
      ip: getClientIp(req),
    });

    const res = NextResponse.json({ success: true, role: result.role, name: result.name });
    res.cookies.set(SESSION_COOKIE_NAME, result.cookie, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    return res;
  } catch (error) {
    console.error("POST /api/admin/login error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
