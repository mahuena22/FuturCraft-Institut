import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getAuditLogs } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const limit = Number(new URL(req.url).searchParams.get("limit") || "100");
    const rows = await getAuditLogs(Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 500) : 100);
    return NextResponse.json(rows);
  } catch (error) {
    console.error("GET /api/admin/audit error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
