import { NextRequest, NextResponse } from "next/server";
import { getStudentSession } from "@/lib/student-auth";
import { getStudentById } from "@/lib/data-service";
import { createFedapayTransaction, fedapayConfigured } from "@/lib/fedapay";

export async function POST(req: NextRequest) {
  const studentId = await getStudentSession();
  if (!studentId) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  if (!fedapayConfigured()) {
    return NextResponse.json({ error: "Paiement en ligne non configuré (FEDAPAY_SECRET_KEY manquant)" }, { status: 503 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const amount = Number(body.amount);
    if (!Number.isInteger(amount) || amount <= 0) {
      return NextResponse.json({ error: "Montant invalide" }, { status: 400 });
    }
    const scheduleId = body.scheduleId ? Number(body.scheduleId) : undefined;

    const data = await getStudentById(studentId);
    if (!data) return NextResponse.json({ error: "Étudiant introuvable" }, { status: 404 });

    if (amount > (data.student.remainingAmount || 0)) {
      return NextResponse.json({ error: "Le montant dépasse le solde restant" }, { status: 400 });
    }

    const origin = req.headers.get("origin") || "https://futurcraft.bj";
    const tx = await createFedapayTransaction({
      amount,
      description: `Paiement formation — ${data.formation?.title || "FuturCraft"} — ${data.student.studentNumber}`,
      callbackUrl: `${origin}/espace-etudiant?payment=success`,
      customer: {
        firstName: data.student.firstName,
        lastName: data.student.lastName,
        email: data.student.email,
        phone: data.student.phone,
      },
      metadata: {
        studentId,
        scheduleId: scheduleId || "",
        amount,
      },
    });

    return NextResponse.json({ ok: true, paymentUrl: tx.url, transactionId: tx.id, reference: tx.reference });
  } catch (error: any) {
    console.error("[fedapay/initiate] error:", error);
    return NextResponse.json({ error: error?.message || "Erreur lors de l'initiation du paiement" }, { status: 500 });
  }
}
