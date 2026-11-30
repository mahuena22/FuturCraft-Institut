import { Suspense } from "react";
import { getStudentById } from "@/lib/data-service";
import { getStudentSession, destroyStudentSession } from "@/lib/student-auth";
import loadDynamic from "next/dynamic";
const StudentPortal = loadDynamic(() => import("@/components/StudentPortal").then((m) => m.StudentPortal), { ssr: false, loading: () => <div className="p-12 text-center text-[var(--color-fc-gray-mid)]">Chargement...</div> });
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Mon Espace Étudiant | FuturCraft Institut",
  description: "Portail étudiant : suivi des paiements, échéancier, reçus certifiés avec QR code, attestations et notifications.",
};

export default async function EspaceEtudiantPage() {
  const studentId = await getStudentSession();

  if (!studentId) {
    redirect("/espace-etudiant/connexion");
  }

  const studentData = await getStudentById(studentId);

  if (!studentData) {
    redirect("/espace-etudiant/connexion");
  }

  // Block accounts that are not yet validated or were rejected
  if (studentData.student.status === "preinscrit" || studentData.student.status === "rejete") {
    await destroyStudentSession();
    redirect("/espace-etudiant/connexion");
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-sm font-semibold text-[var(--color-fc-gray-mid)]">Chargement de votre espace étudiant...</div>
        </div>
      }
    >
      <StudentPortal initialData={studentData} />
    </Suspense>
  );
}