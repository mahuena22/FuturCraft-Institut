import { NextRequest, NextResponse } from "next/server";
import { requireAuth, getAdminName } from "@/lib/auth";
import { reviewStudentChangeRequest } from "@/lib/data-service";
import { logAudit } from "@/lib/audit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const { id } = await context.params;
    const requestId = Number(id);
    if (!Number.isInteger(requestId) || requestId <= 0) {
      return NextResponse.json({ error: "Identifiant invalide" }, { status: 400 });
    }
    const body = await req.json().catch(() => ({}));
    const action = body?.action;
    if (action !== "approve" && action !== "reject") {
      return NextResponse.json({ error: "Action invalide" }, { status: 400 });
    }

    const updated = await reviewStudentChangeRequest(requestId, action, {
      note: typeof body.note === "string" ? body.note : undefined,
      adminName: getAdminName(),
    });
    if (!updated) {
      return NextResponse.json({ error: "Demande introuvable ou déjà traitée" }, { status: 404 });
    }

    void logAudit({
      actor: getAdminName(),
      action: action === "approve" ? "approve_change_request" : "reject_change_request",
      targetType: "change_request",
      targetId: requestId,
      details: typeof body.note === "string" ? body.note : "",
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    });

    return NextResponse.json({
      success: true,
      request: updated,
      message:
        action === "approve"
          ? "Demande validée : les modifications ont été appliquées au profil."
          : "Demande refusée : l'étudiant a été notifié.",
    });
  } catch (error) {
    console.error("POST /api/admin/change-requests/[id]/review error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
