import { Star } from "lucide-react";

export function clampStarRating(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.min(5, Math.max(1, Math.round(n)));
}

/** Affichage lecture seule des étoiles (1 à 5). */
export function StarRating({ value, className = "h-4 w-4" }: { value: unknown; className?: string }) {
  const rating = clampStarRating(value);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Note : ${rating} étoile(s) sur 5`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`${className} ${s <= rating ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"}`}
        />
      ))}
    </span>
  );
}

/** Widget admin « ÉVALUER » : clic sur une étoile pour attribuer la note. */
export function StarRatingInput({
  value,
  onRate,
  busy = false,
}: {
  value: unknown;
  onRate: (rating: number) => void;
  busy?: boolean;
}) {
  const rating = clampStarRating(value);
  return (
    <span className="inline-flex items-center gap-0.5" title="Évaluer l'étudiant">
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          disabled={busy}
          onClick={() => onRate(s)}
          aria-label={`Attribuer ${s} étoile(s)`}
          className="p-0.5 transition-transform hover:scale-125 disabled:opacity-50"
        >
          <Star
            className={`h-4 w-4 ${s <= rating ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-300"}`}
          />
        </button>
      ))}
    </span>
  );
}
