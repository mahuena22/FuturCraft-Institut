import { getBlogArticles } from "@/lib/data-service";
import { ActualitesExplorer } from "@/components/ActualitesExplorer";
import { PageIntroI18n } from "@/components/PageIntroI18n";

export const revalidate = 300;
export const metadata = {
  title: "Actualités & Blog Tech | FuturCraft Institut Bénin",
  description:
    "Suivez les dernières tendances numériques, les conseils d'orientation et les événements de FuturCraft Institut à Godomey, Supermarché O Bénin Avant pk14.",
};

export default async function ActualitesPage() {
  const articles = await getBlogArticles();

  return (
    <div className="min-h-screen bg-[var(--color-fc-bg)]">
      <PageIntroI18n eyebrowKey="pages.actualitesEyebrow" titleKey="pages.actualitesTitle" descriptionKey="pages.actualitesDescription" />
      <div className="page-container py-14 sm:py-20">
        <ActualitesExplorer articles={articles} />
      </div>
    </div>
  );
}
