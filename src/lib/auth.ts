import { cookies } from "next/headers";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

const SESSION_COOKIE = "fc_admin_session";
const MAX_AGE = 60 * 60 * 24 * 2; // 2 days

export type AdminRole = "super_admin" | "admin" | "agent" | "financier" | "etudiant";

export interface AdminSession {
  role: AdminRole;
  name: string;
  userId: number; // 0 = super-admin configuré par variable d'environnement (ADMIN_PASSWORD)
}

function secret(): string {
  return process.env.ADMIN_PASSWORD || "";
}

export function getAdminName(): string {
  return process.env.ADMIN_NAME || "Yoan Melson DANSOU";
}

function sign(value: string): string {
  const hash = createHash("sha256").update(`${value}:${secret()}`).digest("hex");
  return `${value}.${hash}`;
}

function verify(token: string): boolean {
  const idx = token.lastIndexOf(".");
  if (idx < 0) return false;
  const value = token.slice(0, idx);
  const hash = token.slice(idx + 1);
  const expected = createHash("sha256").update(`${value}:${secret()}`).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(hash), Buffer.from(expected));
  } catch {
    return false;
  }
}

// --- Session payload -------------------------------------------------------
// Format actuel : `${expires}|${role}|${userId}|${encodeURIComponent(name)}`
// Format historique (encore accepté) : `${expires}` → super-admin (env).

function parseSession(token: string): AdminSession | null {
  if (!secret()) return null;
  const parts = token.split(".");
  if (parts.length < 2) return null;
  const expires = Number(parts[0]);
  if (Number.isNaN(expires) || Date.now() > expires) return null;
  if (!verify(token)) return null;
  const payload = token.slice(0, token.lastIndexOf("."));
  const fields = payload.split("|");
  if (fields.length < 4) {
    // Ancien cookie : super-admin via ADMIN_PASSWORD.
    return { role: "super_admin", name: getAdminName(), userId: 0 };
  }
  const role = (fields[1] as AdminRole) || "super_admin";
  let name = getAdminName();
  try {
    name = decodeURIComponent(fields.slice(3).join("|")) || name;
  } catch {
    // nom illisible → repli sur le nom du super-admin
  }
  return { role, name, userId: Number(fields[2]) || 0 };
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return parseSession(token);
}

export async function isAuthenticated(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}

export function isSuperAdmin(session: AdminSession | null): boolean {
  return session?.role === "super_admin";
}

// --- Passwords of staff accounts (users.password_hash) ---------------------
// Format : `scrypt:<saltHex>:<hashHex>` (scrypt de Node, aucun secret requis).

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored || !password) return false;
  const [scheme, salt, expectedHex] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !expectedHex) return false;
  try {
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

// --- Authentication ----------------------------------------------------------

export function authenticate(
  password: string,
  session?: { role?: AdminRole; name?: string; userId?: number }
): { ok: boolean; cookie: string | null; role?: AdminRole; name?: string; userId?: number } {
  const configuredSecret = secret();
  if (!configuredSecret) return { ok: false, cookie: null };

  const expected = Buffer.from(configuredSecret);
  const provided = Buffer.from(password);
  const valid =
    provided.length === expected.length &&
    timingSafeEqual(provided, expected);
  if (!valid) return { ok: false, cookie: null };

  const role = session?.role || "super_admin";
  const name = session?.name || getAdminName();
  const userId = session?.userId ?? 0;
  const expires = Date.now() + MAX_AGE * 1000;
  const payload = `${expires}|${role}|${userId}|${encodeURIComponent(name)}`;
  return { ok: true, cookie: sign(payload), role, name, userId };
}

// Session d'un compte personnel créé par le super-admin (agent, financier…).
// À appeler uniquement après vérification du mot de passe (verifyPassword).
export function authenticateStaff(account: { id: number; name: string; role: string }): {
  ok: boolean;
  cookie: string | null;
  role?: AdminRole;
  name?: string;
  userId?: number;
} {
  if (!secret()) return { ok: false, cookie: null };
  const role = (account.role as AdminRole) || "agent";
  const expires = Date.now() + MAX_AGE * 1000;
  const payload = `${expires}|${role}|${account.id}|${encodeURIComponent(account.name)}`;
  return { ok: true, cookie: sign(payload), role, name: account.name, userId: account.id };
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const SESSION_MAX_AGE = MAX_AGE;

export async function requireAuth(): Promise<NextResponse | null> {
  const ok = await isAuthenticated();
  if (!ok) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  return null;
}

export async function requireSuperAdmin(): Promise<NextResponse | null> {
  const session = await getAdminSession();
  if (!session || !isSuperAdmin(session)) {
    return NextResponse.json(
      { error: "Action réservée à l'administrateur principal" },
      { status: 403 }
    );
  }
  return null;
}
