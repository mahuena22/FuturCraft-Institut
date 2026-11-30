import { db } from "@/db";
import { sql } from "drizzle-orm";

export type AuditAction =
  | "validate_student"
  | "reject_student"
  | "validate_scholarship"
  | "refuse_scholarship"
  | "record_payment"
  | "update_formation"
  | "delete_article"
  | "update_article"
  | "create_article"
  | "admin_login";

export async function ensureAuditTable() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "audit_logs" (
      "id" serial PRIMARY KEY,
      "actor" text NOT NULL,
      "action" text NOT NULL,
      "target_type" text,
      "target_id" text,
      "details" text,
      "ip" text,
      "created_at" timestamp DEFAULT now() NOT NULL
    )
  `);
}

export async function logAudit(params: {
  actor: string;
  action: AuditAction | string;
  targetType?: string;
  targetId?: string | number;
  details?: string;
  ip?: string;
}) {
  try {
    await ensureAuditTable();
    await db.execute(sql`
      INSERT INTO "audit_logs" ("actor", "action", "target_type", "target_id", "details", "ip")
      VALUES (${params.actor}, ${params.action}, ${params.targetType || null}, ${params.targetId != null ? String(params.targetId) : null}, ${params.details || null}, ${params.ip || null})
    `);
  } catch (e) {
    console.error("[audit] failed:", e);
  }
}

export async function getAuditLogs(limit = 100) {
  await ensureAuditTable();
  const res = await db.execute(sql`
    SELECT * FROM "audit_logs" ORDER BY "created_at" DESC LIMIT ${limit}
  `);
  return (res as any).rows || [];
}
