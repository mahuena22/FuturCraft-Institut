import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { db } from "@/db";
import { students, payments } from "@/db/schema";
import { sql, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

interface MonthBucket {
  key: string; // YYYY-MM
  label: string; // MMM YYYY
  inscriptions: number;
  collected: number; // FCFA
}

export async function GET() {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    // Last 6 months buckets
    const buckets: MonthBucket[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
      buckets.push({ key, label, inscriptions: 0, collected: 0 });
    }
    const bucketMap = new Map(buckets.map((b) => [b.key, b]));

    // Inscriptions per month (students.createdAt is a timestamp)
    const inscRows = await db
      .select({
        month: sql<string>`to_char(${students.createdAt}, 'YYYY-MM')`,
        count: sql<number>`count(*)::int`,
      })
      .from(students)
      .groupBy(sql`to_char(${students.createdAt}, 'YYYY-MM')`);
    for (const r of inscRows) {
      const b = bucketMap.get(r.month);
      if (b) b.inscriptions = Number(r.count);
    }

    // Collected per month (payments.paidAt is text — try to parse)
    const payRows = await db.select({ paidAt: payments.paidAt, amount: payments.amount }).from(payments).orderBy(desc(payments.createdAt)).limit(2000);
    for (const p of payRows) {
      if (!p.paidAt) continue;
      const d = new Date(p.paidAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const b = bucketMap.get(key);
      if (b) b.collected += Number(p.amount) || 0;
    }

    // Status breakdown
    const statusRows = await db
      .select({ status: students.status, count: sql<number>`count(*)::int` })
      .from(students)
      .groupBy(students.status);

    return NextResponse.json({
      months: buckets,
      statusBreakdown: statusRows.map((r) => ({ status: r.status, count: Number(r.count) })),
    });
  } catch (error) {
    console.error("GET /api/admin/stats/history error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
