// Complétude d'un profil étudiant entrepreneur-visible :
// photo, CV, au moins un module coché acquis, photo(s) « à l'œuvre », vidéo de pratique.

export interface ProfileCompletenessInput {
  avatarUrl?: string | null;
  cvUrl?: string | null;
  galleryImages?: string | null;
  practiceVideoUrl?: string | null;
  moduleProgress?: string | null;
}

export interface ProfileCheck {
  key: "photo" | "cv" | "modules" | "gallery" | "video";
  label: string;
  done: boolean;
}

export interface ProfileCompleteness {
  checks: ProfileCheck[];
  doneCount: number;
  total: number;
  percent: number;
  isComplete: boolean;
  missing: ProfileCheck[];
}

export function parseGalleryImages(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function countDoneModules(moduleProgress: string | null | undefined): number {
  if (!moduleProgress) return 0;
  try {
    const parsed = JSON.parse(moduleProgress);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return 0;
    return Object.values(parsed).filter((v) => v === "done").length;
  } catch {
    return 0;
  }
}

export function getProfileCompleteness(input: ProfileCompletenessInput): ProfileCompleteness {
  const checks: ProfileCheck[] = [
    { key: "photo", label: "Photo de profil", done: Boolean(input.avatarUrl) },
    { key: "cv", label: "CV déposé (PDF)", done: Boolean(input.cvUrl) },
    {
      key: "modules",
      label: "Au moins un module coché comme acquis",
      done: countDoneModules(input.moduleProgress) >= 1,
    },
    {
      key: "gallery",
      label: "Photo(s) de pratique « à l'œuvre »",
      done: parseGalleryImages(input.galleryImages).length >= 1,
    },
    { key: "video", label: "Vidéo de pratique « à l'œuvre »", done: Boolean(input.practiceVideoUrl) },
  ];
  const doneCount = checks.filter((c) => c.done).length;
  return {
    checks,
    doneCount,
    total: checks.length,
    percent: checks.length ? Math.round((doneCount / checks.length) * 100) : 0,
    isComplete: doneCount === checks.length,
    missing: checks.filter((c) => !c.done),
  };
}
