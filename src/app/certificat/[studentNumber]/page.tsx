import Link from "next/link";
import { Award, Download, CheckCircle2, XCircle, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { students, formations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { PageIntro } from "@/components/PageIntro";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Certificat Professionnel | FuturCraft Institut",
};

function formatDateFr(d: string | null | undefined): string {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}

export default async function CertificatPage({
  params,
}: {
  params: Promise<{ studentNumber: string }>;
}) {
  const { studentNumber } = await params;

  const [student] = await db
    .select()
    .from(students)
    .where(eq(students.studentNumber, studentNumber.toUpperCase()))
    .limit(1);

  const valid = Boolean(student) && ["inscrit", "actif", "termine"].includes(student.status);

  const formation = student
    ? (await db.select().from(formations).where(eq(formations.id, student.formationId)))[0]
    : null;

  return (
    <div className="min-h-screen bg-[var(--color-fc-bg)]">
      <PageIntro
        eyebrow="Vérification de certificat"
        title={valid ? "Certificat authentique" : "Certificat introuvable"}
        description={
          valid
            ? "Ce certificat a bien été délivré par FuturCraft Institut. Vous pouvez le télécharger au format PDF."
            : "Aucun certificat valide n'a été trouvé pour ce numéro. Vérifiez le matricule ou contactez l'administration."
        }
      />

      <div className="page-container max-w-3xl py-12 sm:py-16">
        <div
          className={`rounded-[2rem] border-2 p-8 sm:p-12 text-center shadow-lg bg-white ${
            valid ? "border-emerald-300" : "border-rose-200"
          }`}
        >
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
              valid ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
            }`}
          >
            {valid ? <CheckCircle2 className="h-8 w-8" /> : <XCircle className="h-8 w-8" />}
          </div>

          {valid && student ? (
            <>
              <div className="mt-6 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
                <ShieldCheck className="h-4 w-4" /> Certificat vérifié
              </div>

              <div className="mt-6 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">
                  Délivré à
                </p>
                <h2 className="font-display text-3xl font-extrabold text-[var(--color-fc-black)]">
                  {student.firstName} {student.lastName}
                </h2>
                <p className="text-sm text-[var(--color-fc-gray-mid)]">
                  Matricule : <strong className="text-[var(--color-fc-black)]">{student.studentNumber}</strong>
                </p>
              </div>

              <div className="mt-6 rounded-2xl bg-[var(--color-fc-bg)] p-5 text-sm">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="text-left">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">Formation</p>
                    <p className="mt-1 font-bold text-[var(--color-fc-black)]">
                      {student.customFormation || formation?.title || "—"}
                    </p>
                  </div>
                  <div className="text-left">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">Durée</p>
                    <p className="mt-1 font-bold text-[var(--color-fc-black)]">{formation?.duration || "—"}</p>
                  </div>
                  <div className="text-left">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">Début</p>
                    <p className="mt-1 font-bold text-[var(--color-fc-black)]">
                      {formatDateFr(student.formationStartDate)}
                    </p>
                  </div>
                  <div className="text-left">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">Statut</p>
                    <p className="mt-1 font-bold text-[var(--color-fc-black)]">
                      {student.status === "termine" ? "Formation terminée" : student.status === "actif" ? "En formation" : "Inscrit"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                <a
                  href={`/api/certificat/${student.studentNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-fc-deep)] px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[var(--color-fc-primary)]"
                >
                  <Download className="h-4 w-4" /> Télécharger le PDF
                </a>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-6 py-3.5 text-sm font-semibold text-[var(--color-fc-black)] transition-colors hover:border-[var(--color-fc-primary)]/30 hover:text-[var(--color-fc-primary)]"
                >
                  Retour à l&apos;accueil
                </Link>
              </div>
            </>
          ) : (
            <div className="mt-6 space-y-3">
              <h2 className="font-display text-2xl font-extrabold text-[var(--color-fc-black)]">
                Matricule {studentNumber.toUpperCase()}
              </h2>
              <p className="text-sm leading-7 text-[var(--color-fc-gray-mid)]">
                Le certificat est disponible uniquement pour les étudiants dont la formation a été validée par
                l&apos;administration. Contactez-nous au <strong>+229 01 43 32 78 32</strong> pour plus d&apos;informations.
              </p>
              <Link
                href="/contact"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--color-fc-deep)] px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[var(--color-fc-primary)]"
              >
                Contacter l&apos;administration
              </Link>
            </div>
          )}
        </div>

        {valid && (
          <p className="mt-6 text-center text-xs text-[var(--color-fc-gray-mid)]">
            <Award className="inline h-3.5 w-3.5 text-[var(--color-fc-primary)]" /> Certificat Professionnel de
            Compétences FuturCraft — vérifiable en ligne à cette adresse.
          </p>
        )}
      </div>
    </div>
  );
}
