"use client";

import { useTranslation } from "@/lib/i18n/provider";
import { PageIntro } from "./PageIntro";

/** PageIntro whose eyebrow/title/description are i18n keys. */
export function PageIntroI18n({
  eyebrowKey,
  titleKey,
  descriptionKey,
}: {
  eyebrowKey: string;
  titleKey: string;
  descriptionKey: string;
}) {
  const { t } = useTranslation();
  return (
    <PageIntro
      eyebrow={t(eyebrowKey)}
      title={t(titleKey)}
      description={t(descriptionKey)}
    />
  );
}
