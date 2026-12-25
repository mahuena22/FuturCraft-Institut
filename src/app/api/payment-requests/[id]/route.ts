import { NextRequest, NextResponse } from "next/server";
import { confirmPaymentRequest, rejectPaymentRequest } from "@/lib/data-service";
import { requireAuth, getAdminName } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const { id } = await context.params;
    const body = await req.json();
    const action = body.action;

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

    if (action === "confirmer") {
      const result = await confirmPaymentRequest(Number(id));
      void logAudit({
        actor: getAdminName(),
        action: "confirm_payment_request",
        targetType: "payment_request",
        targetId: Number(id),
        details: `Reçu ${result.payment?.receiptNumber} — ${result.payment?.amount?.toLocaleString("fr-FR")} FCFA`,
        ip,
      });
      return NextResponse.json({
        success: true,
        message: "Paiement confirmé et reçu généré",
        payment: result.payment,
        receipt: result.receipt,
      });
    }

    if (action === "rejeter") {
      await rejectPaymentRequest(Number(id));
      void logAudit({
        actor: getAdminName(),
        action: "reject_payment_request",
        targetType: "payment_request",
        targetId: Number(id),
        ip,
      });
      return NextResponse.json({ success: true, message: "Demande de paiement rejetée" });
    }

    return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
  } catch (error: any) {
    console.error("POST /api/payment-requests/[id] error:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}