import { NextRequest, NextResponse } from "next/server";
import { requireAuth, getAdminName } from "@/lib/auth";
import { cancelPayment } from "@/lib/data-service";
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
    const note = typeof body.note === "string" ? body.note.trim() : "";

    const payment = await cancelPayment(paymentId, { adminName: getAdminName(), note });

    void logAudit({
      actor: getAdminName(),
      action: "cancel_payment",
      targetType: "payment",
      targetId: paymentId,
      details: `${payment.receiptNumber} — ${payment.amount} FCFA${note ? ` — ${note}` : ""}`,
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    });

    return NextResponse.json({
      success: true,
      payment,
      message: "Paiement annulé : les soldes de l'étudiant ont été restaurés et le reçu retiré.",
    });
  } catch (error: any) {
    console.error("POST /api/admin/payments/[id]/cancel error:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur lors de l'annulation du paiement" },
      { status: error?.message ? 400 : 500 }
    );
  }
}
