import { NextRequest, NextResponse } from "next/server";
import { recordPayment } from "@/lib/data-service";
import { verifyFedapayWebhook, getFedapayTransaction } from "@/lib/fedapay";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-fedapay-signature") || req.headers.get("fedapay-signature");

  // Verify signature if secret configured
  if (process.env.FEDAPAY_WEBHOOK_SECRET) {
    if (!verifyFedapayWebhook(rawBody, signature)) {
      console.warn("[fedapay/webhook] signature invalide");
      return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
    }
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Payload invalide" }, { status: 400 });
  }

  const eventName = payload?.name || payload?.event || payload?.type;
  const tx = payload?.data?.transaction || payload?.transaction || payload?.data;

  // Only handle approved transactions
  if (eventName && !String(eventName).toLowerCase().includes("approved") && !String(eventName).toLowerCase().includes("completed")) {
    // Could be "transaction.declined" — just acknowledge
    return NextResponse.json({ ok: true, ignored: true });
  }

  const status = (tx?.status || "").toLowerCase();
  if (status && status !== "approved" && status !== "completed" && status !== "transferred") {
    return NextResponse.json({ ok: true, ignored: true, status });
  }

  try {
    // Fetch full transaction from Fedapay to get metadata (webhook may omit)
    let fullTx = tx;
    if (tx?.id && !tx?.metadata) {
      try { fullTx = await getFedapayTransaction(tx.id); } catch { fullTx = tx; }
    }
    const meta = fullTx?.metadata || tx?.metadata || {};
    const studentId = Number(meta.studentId || meta.student_id);
    const amount = Number(meta.amount || fullTx?.amount || tx?.amount);
    const scheduleId = meta.scheduleId || meta.schedule_id;
    const reference = fullTx?.reference || tx?.reference || `FEDAPAY-${Date.now()}`;

    if (!studentId || !amount) {
      console.error("[fedapay/webhook] metadata manquante:", meta);
      return NextResponse.json({ error: "Metadata manquante (studentId/amount)" }, { status: 400 });
    }

    await recordPayment({
      studentId,
      scheduleId: scheduleId ? Number(scheduleId) : undefined,
      amount,
      paymentMethod: "Fedapay (MTN MoMo / Moov Money / Carte)",
      recordedBy: "Fedapay (paiement en ligne)",
      transactionRef: String(reference),
      notes: `Paiement en ligne Fedapay — Réf ${reference}`,
    });

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error("[fedapay/webhook] error:", error);
    // Return 200 to avoid retries on permanent errors? Use 500 to allow retry
    return NextResponse.json({ error: error?.message || "Erreur" }, { status: 500 });
  }
}
