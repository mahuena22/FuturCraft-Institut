"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  GraduationCap,
  Briefcase,
  Layers,
  Menu,
  X,
  UserCheck,
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronDown,
  Code2,
  Cpu,
  Palette,
  Camera,
  TrendingUp,
  Wind,
  Pen,
  Phone,
  HelpCircle,
  ShieldCheck,
} from "lucide-react";

import { LanguageSwitcher, useTranslation } from "@/lib/i18n/provider";

const formations = [
  { label: "Développement Web Fullstack", short: "Web", href: "/formation/developpement-web-fullstack", icon: Code2 },
  { label: "IA & Machine Learning", short: "IA", href: "/formation/developpement-intelligence-artificielle", icon: Cpu },
  { label: "Web Design UI/UX", short: "Design", href: "/formation/web-design-ui-ux", icon: Palette },
  { label: "Pilotage de Drone", short: "Drone", href: "/formation/pilotage-de-drone", icon: Wind },
  { label: "Marketing Digital", short: "Marketing", href: "/formation/marketing-digital", icon: TrendingUp },
  { label: "Graphisme & Sérigraphie", short: "Graphisme", href: "/formation/graphisme-et-serigraphie", icon: Pen },
  { label: "Audiovisuel & Montage", short: "Audiovisuel", href: "/formation/photographie-cadrage-et-montage-video", icon: Camera },
  { label: "Cybersécurité", short: "Cybersécurité", href: "/formation/cybersecurite", icon: ShieldCheck },
];

export function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [formationsOpen, setFormationsOpen] = useState(false);
  const { t } = useTranslation();

  // Detect scroll for header style change
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    const t = setTimeout(() => {
      setMobileMenuOpen(false);
      setFormationsOpen(false);
    }, 0);
    return () => clearTimeout(t);
  }, [pathname]);

  const navLinks = [
    { label: t("nav.formations"), href: "/formations", icon: BookOpen, hasMega: true },
    { label: t("nav.admissions"), href: "/admissions", icon: GraduationCap },
    { label: t("nav.vie"), href: "/vie-a-futurcraft", icon: CalendarDays },
    { label: t("nav.projets"), href: "/projets-etudiants", icon: Layers },
    { label: t("nav.entreprises"), href: "/entreprises", icon: Briefcase },
    { label: t("nav.institut"), href: "/institut", icon: Building2 },
    { label: t("nav.faq"), href: "/faq", icon: HelpCircle },
    { label: t("nav.contact"), href: "/contact", icon: Phone },
  ];

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-[var(--color-fc-bg)]/98 backdrop-blur-xl shadow-lg shadow-[var(--color-fc-deep)]/10 border-b border-[var(--color-fc-gray-light)]/70"
            : "bg-[var(--color-fc-bg)]/95 backdrop-blur-md border-b border-[var(--color-fc-gray-light)]/50"
        }`}
      >
        <div className="h-[2px] bg-[var(--color-fc-cyan)]" />

        <div className="mx-auto max-w-[84rem] px-4 sm:px-6 lg:px-10">
          <div className="flex h-[72px] items-center justify-between gap-6">

            {/* ── Brand ── */}
            <Link href="/" className="group flex shrink-0 items-center gap-3">
              <div className="relative flex h-10 items-center justify-center rounded-xl bg-white px-2">
                <Image
                  src="/images/Logo-crop.png"
                  alt="Logo FuturCraft Institut"
                  width={507}
                  height={340}
                  className="h-8 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="font-display text-[1.15rem] font-extrabold leading-none tracking-tight text-[var(--color-fc-black)]">
                  FuturCraft<span className="text-[var(--color-fc-cyan)]">.</span>
                </span>
                <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--color-fc-gray-mid)]">
                  Institut
                </span>
              </div>
            </Link>

            {/* ── Desktop Nav ── */}
            <nav className="hidden xl:flex items-center gap-0.5">
              {navLinks.map((link) => {
                const active = isActive(link.href);

                if (link.hasMega) {
                  return (
                    <div
                      id="formations-menu"
                      key={link.href}
                      className="relative"
                      onMouseEnter={() => setFormationsOpen(true)}
                      onMouseLeave={() => setFormationsOpen(false)}
                    >
                      <button
                        aria-expanded={formationsOpen}
                        aria-haspopup="true"
                        aria-controls="formations-panel"
                        type="button"
                        onClick={() => setFormationsOpen((open) => !open)}
                        className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold transition-all duration-200 ${
                          active
                            ? "text-[var(--color-fc-primary)] bg-[var(--color-fc-primary)]/8 font-semibold"
                            : "text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)] hover:bg-[var(--color-fc-gray-light)]/30"
                        }`}
                      >
                        {link.label}
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${formationsOpen ? "rotate-180" : ""}`}
                        />
                      </button>

                      {/* Mega dropdown */}
                      <div
                        id="formations-panel"
                        className={`absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[22rem] transition-all duration-250 ${
                          formationsOpen
                            ? "opacity-100 translate-y-0 pointer-events-auto"
                            : "opacity-0 -translate-y-2 pointer-events-none"
                        }`}
                      >
                        <div className="bg-white rounded-2xl shadow-2xl shadow-[var(--color-fc-deep)]/10 border border-[var(--color-fc-gray-light)] overflow-hidden">
                          <div className="px-4 pt-4 pb-2 flex items-center justify-between">
                            <p className="text-[10px] font-black uppercase tracking-widest text-[var(--color-fc-gray-mid)]">
                              Nos formations
                            </p>
                            <span className="text-[10px] font-semibold text-[var(--color-fc-cyan)]">{formations.length} parcours</span>
                          </div>
                          <div className="p-2 grid gap-1">
                            {formations.map(({ label, short, href, icon: Icon }) => (
                              <Link
                                key={href}
                                href={href}
                                className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[var(--color-fc-primary)]/8 group/item transition-all duration-200"
                              >
                                <div className="w-9 h-9 rounded-xl bg-[var(--color-fc-primary)]/10 flex items-center justify-center shrink-0 group-hover/item:bg-[var(--color-fc-primary)] group-hover/item:scale-105 transition-all duration-200">
                                  <Icon className="w-4 h-4 text-[var(--color-fc-primary)] group-hover/item:text-white transition-colors" />
                                </div>
                                <div className="min-w-0">
                                  <span className="block text-sm text-[var(--color-fc-black)] font-semibold group-hover/item:text-[var(--color-fc-primary)] transition-colors truncate">
                                    {label}
                                  </span>
                                  <span className="block text-[11px] text-[var(--color-fc-gray-mid)]">{short}</span>
                                </div>
                                <ArrowRight className="w-3.5 h-3.5 ml-auto text-[var(--color-fc-gray-light)] opacity-0 -translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0 group-hover/item:text-[var(--color-fc-primary)] transition-all duration-200" />
                              </Link>
                            ))}
                          </div>
                          <div className="border-t border-[var(--color-fc-gray-light)] p-3">
                            <Link
                              href="/formations"
                              className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--color-fc-primary)] text-white text-xs font-bold hover:bg-[var(--color-fc-deep)] transition-colors"
                            >
                              <span>Voir toutes les formations</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`rounded-xl px-3 py-2 text-[13px] font-semibold transition-all duration-200 ${
                        active
                          ? "text-[var(--color-fc-primary)] bg-[var(--color-fc-primary)]/8 font-semibold"
                          : "text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)] hover:bg-[var(--color-fc-gray-light)]/30"
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
              })}
            </nav>

{/* ── Desktop Actions ── */}
            <div className="hidden sm:flex items-center gap-2">
              <LanguageSwitcher />
              <Link
                href="/espace-etudiant"
                className="rounded-xl px-4 py-2.5 text-[13px] font-semibold text-[var(--color-fc-gray-mid)] transition-colors hover:text-[var(--color-fc-primary)]"
              >
                {t("nav.monEspace")}
              </Link>
              <Link
                href="/inscription"
                className="group inline-flex items-center gap-2 rounded-xl bg-[var(--color-fc-deep)] px-5 py-2.5 text-[13px] font-bold text-white transition-all hover:bg-[var(--color-fc-primary)] hover:shadow-lg hover:shadow-[var(--color-fc-primary)]/20"
              >
                {t("nav.candidater")}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            {/* ── Mobile toggle ── */}
            <div className="flex xl:hidden items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)] hover:bg-[var(--color-fc-gray-light)]/30 transition-colors focus:outline-none"
                aria-label="Menu"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile Drawer ── */}
        <div
          className={`xl:hidden transition-all duration-300 overflow-hidden ${
            mobileMenuOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="bg-[var(--color-fc-bg)] border-t border-[var(--color-fc-gray-light)]/50 px-4 pt-3 pb-6 shadow-2xl shadow-[var(--color-fc-deep)]/10">
            <div className="space-y-0.5">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? "text-[var(--color-fc-primary)] bg-[var(--color-fc-primary)]/8 font-semibold"
                      : "text-[var(--color-fc-gray-mid)] hover:bg-[var(--color-fc-gray-light)]/30"
                  }`}
                >
                  {Icon && <Icon className="w-4 h-4 text-[var(--color-fc-primary)] shrink-0" />}
                  {link.label}
                  {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[var(--color-fc-primary)]" />}
                </Link>
              );
            })}
          </div>

          <div className="pt-4 mt-3 border-t border-[var(--color-fc-gray-light)]/50 flex flex-col gap-2">
            <Link
              href="/espace-etudiant"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-[var(--color-fc-gray-mid)] bg-[var(--color-fc-gray-light)]/30 hover:bg-[var(--color-fc-gray-light)]/50 transition-colors"
            >
              <UserCheck className="w-4 h-4 text-[var(--color-fc-primary)]" />
              {t("nav.accederEspace")}
            </Link>
            <Link
              href="/inscription"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white bg-[var(--color-fc-primary)] shadow-md shadow-[var(--color-fc-primary)]/25 hover:bg-[var(--color-fc-deep)] transition-all"
            >
              {t("nav.candidaterMaintenant")}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div className="flex items-center justify-between text-xs text-[var(--color-fc-gray-mid)] pt-1 px-1">
              <Link href="/recu" onClick={() => setMobileMenuOpen(false)} className="hover:text-[var(--color-fc-primary)] transition-colors">
                {t("nav.verifierRecu")}
              </Link>
              <Link href="/admin" onClick={() => setMobileMenuOpen(false)} className="text-[var(--color-fc-cyan)] font-semibold hover:text-[var(--color-fc-primary)] transition-colors">
                Administration
              </Link>
            </div>
          </div>
          </div>
        </div>
      </header>

      {/* Overlay for mega menu */}
      {formationsOpen && (
        <div className="fixed inset-0 z-40 bg-[var(--color-fc-black)]/5" />
      )}
    </>
  );
}
