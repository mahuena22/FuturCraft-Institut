"use client";

import { useEffect, useState } from "react";
import { TrendingUp, Users, Wallet } from "lucide-react";

interface MonthBucket {
  key: string;
  label: string;
  inscriptions: number;
  collected: number;
}

interface HistoryData {
  months: MonthBucket[];
  statusBreakdown: { status: string; count: number }[];
}

/** Lightweight inline SVG bar chart — no external dependency */
function BarChart({
  data,
  color = "var(--color-fc-primary)",
  formatValue,
}: {
  data: { label: string; value: number }[];
  color?: string;
  formatValue?: (v: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end justify-between gap-2 h-40">
      {data.map((d) => {
        const h = Math.max(4, Math.round((d.value / max) * 140));
        return (
          <div key={d.label} className="flex-1 flex flex-col items-center justify-end gap-1.5 group">
            <span className="text-[10px] font-bold text-[var(--color-fc-black)] opacity-0 group-hover:opacity-100 transition-opacity">
              {formatValue ? formatValue(d.value) : d.value}
            </span>
            <div
              className="w-full max-w-12 rounded-t-lg transition-all duration-300 group-hover:opacity-80"
              style={{ height: `${h}px`, backgroundColor: color }}
              title={`${d.label}: ${formatValue ? formatValue(d.value) : d.value}`}
            />
            <span className="text-[10px] font-semibold text-[var(--color-fc-gray-mid)]">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

const STATUS_LABELS: Record<string, string> = {
  preinscrit: "Préinscrits",
  inscrit: "Inscrits",
  actif: "Actifs",
  termine: "Terminés",
  rejete: "Rejetés",
  suspendu: "Suspendus",
  alumni: "Alumni",
  en_attente: "En attente",
};

export function AdminLiveCharts() {
  const [history, setHistory] = useState<HistoryData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/admin/stats/history");
        if (!res.ok) throw new Error("load failed");
        const d = await res.json();
        if (!cancelled) setHistory(d);
      } catch {
        if (!cancelled) setError(true);
      }
    };
    void load();
    // Refresh every 60s
    const interval = setInterval(load, 60000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-6 text-sm text-[var(--color-fc-gray-mid)]">
        Impossible de charger les statistiques.
      </div>
    );
  }

  if (!history) {
    return (
      <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-6">
        <div className="h-40 animate-pulse rounded-xl bg-[var(--color-fc-bg)]" />
      </div>
    );
  }

  const inscriptionsData = history.months.map((m) => ({ label: m.label, value: m.inscriptions }));
  const collectedData = history.months.map((m) => ({ label: m.label, value: m.collected }));
  const statusData = history.statusBreakdown
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);
  const totalStudents = statusData.reduce((acc, s) => acc + s.count, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Inscriptions chart */}
      <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[var(--color-fc-black)] flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--color-fc-primary)]" />
            Inscriptions (6 mois)
          </h3>
          <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
          </span>
        </div>
        <div className="mt-4">
          <BarChart data={inscriptionsData} />
        </div>
      </div>

      {/* Collected chart */}
      <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[var(--color-fc-black)] flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[var(--color-fc-primary)]" />
            Encaissements (6 mois)
          </h3>
        </div>
        <div className="mt-4">
          <BarChart
            data={collectedData}
            color="var(--color-fc-cyan)"
            formatValue={(v) => `${Math.round(v / 1000)}k`}
          />
        </div>
        <p className="mt-2 text-[10px] text-[var(--color-fc-gray-mid)]">Montants en milliers de FCFA</p>
      </div>

      {/* Status breakdown */}
      <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[var(--color-fc-black)] flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[var(--color-fc-primary)]" />
            Répartition des étudiants
          </h3>
        </div>
        <div className="mt-4 space-y-3">
          {statusData.length === 0 ? (
            <p className="text-xs text-[var(--color-fc-gray-mid)]">Aucune donnée.</p>
          ) : (
            statusData.map((s) => {
              const pct = totalStudents > 0 ? Math.round((s.count / totalStudents) * 100) : 0;
              return (
                <div key={s.status}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--color-fc-black)]">
                      {STATUS_LABELS[s.status] || s.status}
                    </span>
                    <span className="text-[var(--color-fc-gray-mid)]">
                      {s.count} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-[var(--color-fc-bg)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--color-fc-primary)] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
