"use client";

import { useTranslation } from "@/lib/i18n/provider";

/** Renders a translated string from the i18n dictionaries. */
export function T({ k }: { k: string }) {
  const { t } = useTranslation();
  return <>{t(k)}</>;
}
