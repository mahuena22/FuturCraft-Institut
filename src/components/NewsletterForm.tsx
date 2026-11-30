"use client";

import { useState, FormEvent } from "react";
import { Mail, CheckCircle2, Send } from "lucide-react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("Veuillez saisir une adresse email valide.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value, source: "newsletter-form" }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Erreur lors de l'inscription");
      }
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.message || "Une erreur est survenue. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="max-w-md rounded-2xl bg-emerald-500/10 border border-emerald-400/30 px-5 py-4 flex items-start gap-3 text-left">
        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-emerald-300">Merci !</p>
          <p className="text-xs text-white/70 mt-0.5">
            La brochure des formations vous sera envoyée à <strong>{email}</strong>. Un conseiller peut aussi vous rappeler.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-1 mt-2 max-w-md flex flex-col sm:flex-row gap-3"
      noValidate
    >
      <div className="relative flex-1">
        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/60" />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Votre adresse email"
          aria-label="Votre adresse email"
          className="w-full rounded-xl border border-white/20 bg-white/5 py-3 pl-10 pr-4 text-sm text-white placeholder:text-white/70 focus:border-[var(--color-fc-cyan)] focus:outline-none focus:ring-2 focus:ring-[var(--color-fc-cyan)]/30"
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--color-fc-cyan)] px-5 py-3 text-sm font-bold text-[var(--color-fc-deep)] shadow-lg shadow-black/15 transition-all hover:-translate-y-0.5 hover:bg-white disabled:opacity-60"
      >
        {submitting ? "Envoi..." : (<><Send className="w-4 h-4" /><span>Recevoir la brochure</span></>)}
      </button>
      {error && <p className="text-xs text-rose-400 sm:absolute sm:-bottom-5">{error}</p>}
    </form>
  );
}
