import { revalidatePath } from "next/cache";

/**
 * Revalidates every public page that displays formation data
 * (prices, fees, durations...). Call after any admin mutation
 * on formations so changes appear instantly on the public site.
 */
export function revalidateFormationPages(slug?: string) {
  const paths = ["/", "/formations", "/admissions", "/inscription", "/faq", "/sitemap.xml"];
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch (e) {
      console.error("[revalidate] error for", p, e);
    }
  }
  if (slug) {
    try {
      revalidatePath(`/formation/${slug}`);
    } catch (e) {
      console.error("[revalidate] error for /formation/" + slug, e);
    }
  }
}

/** Revalidates public pages showing student projects and talents. */
export function revalidateProjectPages() {
  for (const p of ["/projets-etudiants", "/entreprises", "/"]) {
    try {
      revalidatePath(p);
    } catch (e) {
      console.error("[revalidate] error for", p, e);
    }
  }
}
