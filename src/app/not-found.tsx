import Link from "next/link";
import { Home, Search, ArrowLeft } from "lucide-react";
import { PageIntro } from "@/components/PageIntro";

export const metadata = {
  title: "Page introuvable | FuturCraft Institut",
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[var(--color-fc-bg)]">
      <PageIntro
        eyebrow="Erreur 404"
        title="Cette page n'existe pas (ou plus)."
        description="Le lien est peut-être erroné ou la page a été déplacée. Revenez à l'accueil ou explorez nos formations."
      />
      <div className="page-container max-w-2xl py-12 sm:py-16">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-fc-deep)] px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[var(--color-fc-primary)]"
          >
            <Home className="h-4 w-4" /> Retour à l&apos;accueil
          </Link>
          <Link
            href="/formations"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-6 py-3.5 text-sm font-semibold text-[var(--color-fc-black)] transition-colors hover:border-[var(--color-fc-primary)]/30 hover:text-[var(--color-fc-primary)]"
          >
            <Search className="h-4 w-4" /> Voir les formations
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-6 py-3.5 text-sm font-semibold text-[var(--color-fc-black)] transition-colors hover:border-[var(--color-fc-primary)]/30 hover:text-[var(--color-fc-primary)]"
          >
            <ArrowLeft className="h-4 w-4" /> Nous contacter
          </Link>
        </div>
      </div>
    </div>
  );
}
