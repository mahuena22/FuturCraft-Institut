import { NextRequest, NextResponse } from "next/server";
import { requireAuth, getAdminName } from "@/lib/auth";
import { transferPayment } from "@/lib/data-service";
import { logAudit } from "@/lib/audit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const { id } = await context.params;
    const paymentId = Number(id);
    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      return NextResponse.json({ error: "Identifiant de paiement invalide" }, { status: 400 });
    }
    const body = await req.json().catch(() => ({}));
    const targetStudentId = Number(body.studentId);
    const note = typeof body.note === "string" ? body.note.trim() : "";
    if (!Number.isInteger(targetStudentId) || targetStudentId <= 0) {
      return NextResponse.json({ error: "Sélectionnez l'étudiant destinataire du paiement" }, { status: 400 });
    }

    const payment = await transferPayment(paymentId, targetStudentId, {
      adminName: getAdminName(),
      note,
    });

    void logAudit({
      actor: getAdminName(),
      action: "transfer_payment",
      targetType: "payment",
      targetId: paymentId,
      details: `${payment.receiptNumber} — ${payment.amount} FCFA — vers étudiant #${targetStudentId}${note ? ` — ${note}` : ""}`,
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    });

    return NextResponse.json({
      success: true,
      payment,
      message: "Paiement transféré : les soldes des deux étudiants ont été mis à jour.",
    });
  } catch (error: any) {
    console.error("POST /api/admin/payments/[id]/transfer error:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur lors du transfert du paiement" },
      { status: error?.message ? 400 : 500 }
    );
  }
}
