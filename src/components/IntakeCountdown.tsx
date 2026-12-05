"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, ArrowRight } from "lucide-react";
import { getCountdownParts, type CountdownParts } from "@/lib/intake";

interface Props {
  label: string;
}

export function IntakeCountdown({ label }: Props) {
  const [parts, setParts] = useState<CountdownParts>(() => getCountdownParts(new Date()));

  useEffect(() => {
    const interval = setInterval(() => setParts(getCountdownParts(new Date())), 1000);
    return () => clearInterval(interval);
  }, []);

  const cells = [
    { value: parts.days, label: "jours" },
    { value: parts.hours, label: "heures" },
    { value: parts.minutes, label: "min" },
    { value: parts.seconds, label: "sec" },
  ];

  return (
    <section className="mx-auto max-w-[84rem] px-4 sm:px-6 lg:px-10">
      <div className="relative overflow-hidden rounded-[2rem] bg-[var(--color-fc-deep)] px-6 py-7 text-white sm:px-10 sm:py-8">
        {/* subtle decorative circles */}
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-56 w-56 rounded-full border border-white/5" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[var(--color-fc-cyan)]">
              <CalendarDays className="h-4 w-4" />
              Prochaine rentrée officielle
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {parts.passed ? "La rentrée a commencé" : `Rentrée du ${label}`}
            </h2>
            <p className="mt-1.5 text-sm text-white/65">
              {parts.passed
                ? "Les inscriptions pour la prochaine cohorte sont ouvertes."
                : "Les inscriptions sont ouvertes. Réservez votre place dès maintenant."}
            </p>
          </div>

          {!parts.passed && (
            <div className="flex items-center gap-2 sm:gap-3">
              {cells.map((cell) => (
                <div
                  key={cell.label}
                  className="min-w-[62px] rounded-2xl border border-white/15 bg-white/10 px-3 py-3 text-center backdrop-blur-sm sm:min-w-[78px] sm:px-4"
                >
                  <div className="font-display text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                    {String(cell.value).padStart(2, "0")}
                  </div>
                  <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-white/60">
                    {cell.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          <Link
            href="/inscription"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--color-fc-cyan)] px-6 py-3.5 text-sm font-bold text-[#06122f] transition-colors hover:bg-white"
          >
            Candidater <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
