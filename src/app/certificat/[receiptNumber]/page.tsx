import { notFound } from "next/navigation";
import Link from "next/link";
import { Award, Download, QrCode, CheckCircle2 } from "lucide-react";
import { PageIntro } from "@/components/PageIntro";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Certificat Professionnel | FuturCraft Institut",
};

export default async function CertificatPage({ params }: { params: Promise<{ receiptNumber: string }> }) {
  const { receiptNumber } = await params;
  // Placeholder: in production, fetch student/certificate data by receiptNumber
  return (
    <div className="min-h-screen bg-[var(--color-fc-bg)]">
      <PageIntro
        eyebrow="Certification"
        title="Certificat Professionnel de Compétences"
        description="Certificat délivré par FuturCraft Institut, vérifiable en ligne."
      />
      <div className="page-container max-w-3xl py-12 sm:py-16">
        <div className="rounded-[2rem] border-2 border-[var(--color-fc-primary)]/20 bg-white p-8 sm:p-12 text-center shadow-lg">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-fc-primary)]/[0.08] text-[var(--color-fc-primary)]">
            <Award className="h-8 w-8" />
          </div>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.25em] text-[var(--color-fc-gray-mid)]">
            FuturCraft Institut certifie que
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold text-[var(--color-fc-black)]">
            [Nom de l&apos;étudiant]
          </h2>
          <p className="mt-2 text-sm text-[var(--color-fc-gray-mid)]">
            a validé avec succès la formation
          </p>
          <p className="mt-4 font-display text-xl font-bold text-[var(--color-fc-primary)]">
            [Titre de la formation]
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4 text-xs text-[var(--color-fc-gray-mid)]">
            <div className="rounded-xl bg-[var(--color-fc-bg)] p-3">
              <p className="font-bold text-[var(--color-fc-black)]">Durée</p>
              <p>[Durée]</p>
            </div>
            <div className="rounded-xl bg-[var(--color-fc-bg)] p-3">
              <p className="font-bold text-[var(--color-fc-black)]">Date de délivrance</p>
              <p>{new Date().toLocaleDateString("fr-FR")}</p>
            </div>
          </div>
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-[var(--color-fc-gray-mid)]">
            <QrCode className="h-4 w-4" />
            <span>Vérification en ligne : futurcraft.bj/recu/{receiptNumber}</span>
          </div>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-fc-deep)] px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[var(--color-fc-primary)]"
            >
              <Download className="h-4 w-4" /> Imprimer / Télécharger (PDF)
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-6 py-3.5 text-sm font-semibold text-[var(--color-fc-black)] transition-colors hover:border-[var(--color-fc-primary)]/30 hover:text-[var(--color-fc-primary)]"
            >
              Retour à l&apos;accueil
            </Link>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-[var(--color-fc-gray-mid)]">
          <CheckCircle2 className="inline h-3.5 w-3.5 text-emerald-600" /> Certificat vérifiable par QR code.
        </p>
      </div>
    </div>
  );
}
