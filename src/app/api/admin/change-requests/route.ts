import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getAdminChangeRequests } from "@/lib/data-service";

export async function GET() {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    return NextResponse.json(await getAdminChangeRequests());
  } catch (error) {
    console.error("GET /api/admin/change-requests error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
