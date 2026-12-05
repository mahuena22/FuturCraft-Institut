import { getProjects } from "@/lib/data-service";
import { ProjectsShowcase } from "@/components/ProjectsShowcase";
import { Layers } from "lucide-react";
import Link from "next/link";
import { PageIntroI18n } from "@/components/PageIntroI18n";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Galerie des Projets Étudiants | FuturCraft Institut Bénin",
  description:
    "Découvrez les projets réalisés par les étudiants de FuturCraft Institut et validés par l'administration.",
};

export default async function ProjetsPage() {
  const projects = await getProjects();

  return (
    <div className="min-h-screen bg-[var(--color-fc-bg)]">
      <PageIntroI18n eyebrowKey="pages.projetsEyebrow" titleKey="pages.projetsTitle" descriptionKey="pages.projetsDescription" />
      <div className="page-container py-14 sm:py-20">
        {/* Live Project Filter & Modal */}
        <ProjectsShowcase projects={projects} />
      </div>
    </div>
  );
}
