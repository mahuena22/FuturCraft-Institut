// Prochaine rentrée officielle FuturCraft Institut
export const NEXT_INTAKE_DATE = new Date("2027-01-11T09:00:00+01:00"); // 11 janvier 2027, 09h00 (heure du Bénin, UTC+1)

export const INTAKE_LABEL_FR = "11 janvier 2027";
export const INTAKE_LABEL_EN = "January 11, 2027";

export function formatIntakeDate(locale: "fr" | "en" = "fr"): string {
  return NEXT_INTAKE_DATE.toLocaleDateString(locale === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  passed: boolean;
}

export function getCountdownParts(now: Date = new Date()): CountdownParts {
  const diff = NEXT_INTAKE_DATE.getTime() - now.getTime();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, passed: true };
  }
  const seconds = Math.floor(diff / 1000) % 60;
  const minutes = Math.floor(diff / 60000) % 60;
  const hours = Math.floor(diff / 3600000) % 24;
  const days = Math.floor(diff / 86400000);
  return { days, hours, minutes, seconds, passed: false };
}

export function daysUntilIntake(now: Date = new Date()): number {
  const diff = NEXT_INTAKE_DATE.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / 86400000));
}
