import {
  getAdminStats,
  getAdminStudentProjects,
  getAllStudents,
  getFormations,
  getPartnershipRequests,
  getBlogArticles,
} from "@/lib/data-service";
import loadDynamic from "next/dynamic";
const AdminPortal = loadDynamic(() => import("@/components/AdminPortal").then((m) => m.AdminPortal), { loading: () => <div className="p-12 text-center text-[var(--color-fc-gray-mid)]">Chargement...</div> });
import { AdminLogin } from "@/components/AdminLogin";
import { isAuthenticated, getAdminSession } from "@/lib/auth";
import { db } from "@/db";
import { payments, students, formations, receipts } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Console d'Administration | FuturCraft Institut",
  description: "Gestion des étudiants, encaissements, cursus, rôles et statistiques administratives.",
};

export default async function AdminPage() {
  const authenticated = await isAuthenticated();
  if (!authenticated) {
    return <AdminLogin />;
  }

  const adminSession = await getAdminSession();
  const stats = await getAdminStats();
  const rawStudents = await getAllStudents();
  const formationsList = await getFormations();
  const partnerships = await getPartnershipRequests();
  const articles = await getBlogArticles();
  const projects = await getAdminStudentProjects();

  const rawPayments = await db
    .select({
      id: payments.id,
      receiptNumber: payments.receiptNumber,
      studentId: payments.studentId,
      amount: payments.amount,
      paymentMethod: payments.paymentMethod,
      transactionRef: payments.transactionRef,
      status: payments.status,
      notes: payments.notes,
      recordedBy: payments.recordedBy,
      paidAt: payments.paidAt,
      studentFirstName: students.firstName,
      studentLastName: students.lastName,
      studentNumber: students.studentNumber,
      formationTitle: formations.title,
      verificationCode: receipts.verificationCode,
    })
    .from(payments)
    .leftJoin(students, eq(payments.studentId, students.id))
    .leftJoin(formations, eq(students.formationId, formations.id))
    .leftJoin(receipts, eq(receipts.paymentId, payments.id))
    .orderBy(desc(payments.createdAt));

  return (
    <AdminPortal
      initialStats={stats}
      initialStudents={rawStudents}
      initialPayments={rawPayments}
      formationsList={formationsList}
      initialPartnerships={partnerships}
      initialArticles={articles}
      initialProjects={projects}
      currentAdmin={adminSession ? { name: adminSession.name, role: adminSession.role, userId: adminSession.userId } : null}
    />
  );
}

