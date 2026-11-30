"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Calendar, Clock, ArrowRight, Search, Filter } from "lucide-react";

interface Article {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  category: string;
  publishedAt: string;
  readTime: string;
  author: string;
}

const PAGE_SIZE = 9;

export function ActualitesExplorer({ articles }: { articles: Article[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tous");
  const [page, setPage] = useState(1);

  const categories = useMemo(() => {
    const set = new Set(articles.map((a) => a.category));
    return ["Tous", ...Array.from(set)];
  }, [articles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (category !== "Tous" && a.category !== category) return false;
      if (q) {
        return (
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          a.author.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [articles, query, category]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-8">
      {/* Search + filter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-fc-gray-mid)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Rechercher un article..."
            className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-white py-3 pl-10 pr-4 text-sm text-[var(--color-fc-black)] outline-none transition-colors focus:border-[var(--color-fc-primary)]"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-[var(--color-fc-gray-mid)]" />
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className="rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-4 py-3 text-sm text-[var(--color-fc-black)] outline-none focus:border-[var(--color-fc-primary)]"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-xs text-[var(--color-fc-gray-mid)]">
        {filtered.length} article{filtered.length > 1 ? "s" : ""} trouvé{filtered.length > 1 ? "s" : ""}
      </p>

      {pageItems.length === 0 ? (
        <div className="rounded-3xl border border-[var(--color-fc-gray-light)] bg-white px-6 py-16 text-center">
          <p className="text-sm text-[var(--color-fc-gray-mid)]">Aucun article ne correspond à votre recherche.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {pageItems.map((art) => (
            <article
              key={art.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-[var(--color-fc-gray-light)] bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-[var(--color-fc-primary)]/30 hover:shadow-xl"
            >
              <div className="aspect-[16/10] overflow-hidden bg-[var(--color-fc-gray-light)]/30 relative">
                <Image
                  src={art.coverImage}
                  alt={art.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3">
                  <span className="rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[var(--color-fc-primary)] shadow-sm backdrop-blur-xs">
                    {art.category}
                  </span>
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-[11px] text-[var(--color-fc-gray-mid)]">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {art.publishedAt}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {art.readTime}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold leading-snug text-[var(--color-fc-black)] transition-colors group-hover:text-[var(--color-fc-primary)]">
                    {art.title}
                  </h3>

                  <p className="line-clamp-3 text-sm leading-relaxed text-[var(--color-fc-gray-mid)]">
                    {art.excerpt}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--color-fc-gray-light)] pt-4 text-xs text-[var(--color-fc-gray-mid)]">
                  <span className="text-[11px] font-semibold text-[var(--color-fc-black)]">{art.author}</span>
                  <Link href={`/actualites/${art.slug}`} className="inline-flex items-center gap-1 font-bold text-[var(--color-fc-primary)]">
                    Lire l&apos;article <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage <= 1}
            className="rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-4 py-2 text-xs font-bold text-[var(--color-fc-black)] disabled:opacity-40"
          >
            ← Précédent
          </button>
          <span className="text-xs text-[var(--color-fc-gray-mid)]">
            Page {safePage} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage >= totalPages}
            className="rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-4 py-2 text-xs font-bold text-[var(--color-fc-black)] disabled:opacity-40"
          >
            Suivant →
          </button>
        </div>
      )}
    </div>
  );
}
