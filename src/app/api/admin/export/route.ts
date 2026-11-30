import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getAllStudents, getFormations } from "@/lib/data-service";

function csvEscape(v: unknown) {
  const s = v == null ? "" : String(v);
  if (/[",\n;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  const kind = new URL(req.url).searchParams.get("kind") || "students";

  try {
    if (kind === "students") {
      const students = await getAllStudents();
      const formations = await getFormations();
      const fMap = new Map(formations.map((f: any) => [f.id, f.title]));
      const headers = ["Matricule", "Prénom", "Nom", "Email", "Téléphone", "WhatsApp", "Ville", "Formation", "Statut", "Total (FCFA)", "Payé (FCFA)", "Reste (FCFA)", "Bourse", "Statut bourse", "% bourse", "Inscrit le"];
      const rows = students.map((s: any) => [
        s.studentNumber, s.firstName, s.lastName, s.email, s.phone, s.whatsapp, s.city,
        fMap.get(s.formationId) || "", s.status,
        s.totalAmount, s.paidAmount, s.remainingAmount,
        s.isScholarshipCandidate ? "Oui" : "Non", s.scholarshipStatus || "none",
        s.scholarshipPercent ?? "", s.createdAt ? new Date(s.createdAt).toLocaleDateString("fr-FR") : "",
      ]);
      const csv = [headers, ...rows].map((r) => r.map(csvEscape).join(";")).join("\n");
      return new NextResponse("\uFEFF" + csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="etudiants-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      });
    }
    if (kind === "payments") {
      const { db } = await import("@/db");
      const { payments, students, formations, receipts } = await import("@/db/schema");
      const { desc, eq } = await import("drizzle-orm");
      const rows = await db
        .select({
          receiptNumber: payments.receiptNumber,
          firstName: students.firstName,
          lastName: students.lastName,
          studentNumber: students.studentNumber,
          formationTitle: formations.title,
          amount: payments.amount,
          paymentMethod: payments.paymentMethod,
          transactionRef: payments.transactionRef,
          status: payments.status,
          paidAt: payments.paidAt,
          verificationCode: receipts.verificationCode,
        })
        .from(payments)
        .leftJoin(students, eq(payments.studentId, students.id))
        .leftJoin(formations, eq(students.formationId, formations.id))
        .leftJoin(receipts, eq(receipts.paymentId, payments.id))
        .orderBy(desc(payments.createdAt));
      const headers = ["Reçu", "Prénom", "Nom", "Matricule", "Formation", "Montant (FCFA)", "Moyen", "Réf transaction", "Statut", "Date", "Code vérification"];
      const csv = [headers, ...rows.map((r: any) => [
        r.receiptNumber, r.firstName, r.lastName, r.studentNumber, r.formationTitle,
        r.amount, r.paymentMethod, r.transactionRef, r.status, r.paidAt, r.verificationCode,
      ])].map((r) => r.map(csvEscape).join(";")).join("\n");
      return new NextResponse("\uFEFF" + csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="paiements-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      });
    }
    return NextResponse.json({ error: "Type d'export inconnu" }, { status: 400 });
  } catch (e) {
    console.error("[export] error:", e);
    return NextResponse.json({ error: "Erreur lors de l'export" }, { status: 500 });
  }
}
