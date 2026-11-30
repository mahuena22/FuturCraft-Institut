import Link from "next/link";
import { Users, Briefcase, GraduationCap, ArrowRight } from "lucide-react";
import { PageIntro } from "@/components/PageIntro";

export const revalidate = 3600;
export const metadata = {
  title: "Espace Alumni | FuturCraft Institut Bénin",
  description:
    "Réseau des anciens étudiants de FuturCraft Institut : offres d'emploi partagées, mentorat et communauté.",
};

export default function AlumniPage() {
  return (
    <div className="min-h-screen bg-[var(--color-fc-bg)]">
      <PageIntro
        eyebrow="Réseau & communauté"
        title="Espace Alumni FuturCraft"
        description="Un réseau d'anciens étudiants pour partager des opportunités, mentorat et expériences."
      />
      <div className="page-container max-w-4xl py-14 sm:py-20">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-fc-primary)]/[0.08] text-[var(--color-fc-primary)]">
              <Briefcase className="h-5 w-5" />
            </div>
            <h3 className="mt-5 font-display text-lg font-bold text-[var(--color-fc-black)]">Offres partagées</h3>
            <p className="mt-2 text-sm leading-7 text-[var(--color-fc-gray-mid)]">
              Les alumni partagent des offres d&apos;emploi et de stage pour les promotions actuelles.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-fc-primary)]/[0.08] text-[var(--color-fc-primary)]">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="mt-5 font-display text-lg font-bold text-[var(--color-fc-black)]">Mentorat</h3>
            <p className="mt-2 text-sm leading-7 text-[var(--color-fc-gray-mid)]">
              Les anciens accompagnent les nouveaux apprenants dans leur montée en compétences.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-fc-primary)]/[0.08] text-[var(--color-fc-primary)]">
              <GraduationCap className="h-5 w-5" />
            </div>
            <h3 className="mt-5 font-display text-lg font-bold text-[var(--color-fc-black)]">Événements</h3>
            <p className="mt-2 text-sm leading-7 text-[var(--color-fc-gray-mid)]">
              Retrouvailles, hackathons alumni et conférences techniques tout au long de l&apos;année.
            </p>
          </div>
        </div>

        <div className="mt-12 rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-8 text-center">
          <h3 className="font-display text-xl font-bold text-[var(--color-fc-black)]">Rejoindre le réseau alumni</h3>
          <p className="mt-2 text-sm text-[var(--color-fc-gray-mid)]">
            Ancien étudiant de FuturCraft ? Contactez-nous pour être référencé dans le réseau.
          </p>
          <Link
            href="/contact"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--color-fc-deep)] px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[var(--color-fc-primary)]"
          >
            Nous contacter <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
