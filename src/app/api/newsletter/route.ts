import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";
import { sendEmail } from "@/lib/email";

// Simple in-memory rate limit
const buckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(ip: string): boolean {
  const now = Date.now();
  const b = buckets.get(ip);
  if (!b || now > b.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (b.count >= 10) return false;
  b.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(ip)) {
    return NextResponse.json({ error: "Trop de tentatives." }, { status: 429 });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Email invalide" }, { status: 400 });
    }

    // Ensure table exists (idempotent)
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "newsletter_subscribers" (
        "id" serial PRIMARY KEY,
        "email" text NOT NULL UNIQUE,
        "source" text,
        "created_at" timestamp DEFAULT now() NOT NULL
      )
    `);
    await db.execute(sql`
      INSERT INTO "newsletter_subscribers" ("email", "source")
      VALUES (${email}, ${String(body.source || "site")})
      ON CONFLICT ("email") DO NOTHING
    `);

    void sendEmail({
      to: email,
      subject: "Bienvenue chez FuturCraft Institut",
      html: `<p>Bonjour,</p>
        <p>Merci pour votre intérêt pour FuturCraft Institut. Vous recevrez nos actualités, conseils carrière et offres de formation.</p>
        <p><a href="https://futurcraft.bj/formations" style="color:#125195;font-weight:700;">Découvrir nos formations →</a></p>`,
    }).catch(() => {});

    return NextResponse.json({ ok: true, message: "Inscription enregistrée." });
  } catch (e) {
    console.error("[newsletter] error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
