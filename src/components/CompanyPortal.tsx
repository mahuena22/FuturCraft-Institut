"use client";

import { useState } from "react";
import {
  Building,
  Briefcase,
  Search,
  CheckCircle2,
  Send,
  MapPin,
  Clock,
  ArrowRight,
  Handshake,
  X,
  Download,
} from "lucide-react";
import Image from "next/image";
import { StarRating } from "@/components/StarRating";

interface OfferItem {
  id: number;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  offerType: string;
  title: string;
  location: string;
  description: string;
  skillsRequired: string;
  deadline: string | null;
  status: string;
}

interface TalentItem {
  name: string;
  formation: string;
  skills: string[];
  status: string;
  campus: string;
  matricule: string;
  promotion?: string;
  photoUrl?: string;
  cvUrl?: string;
  starRating?: number;
  galleryImages?: string[];
  practiceVideoUrl?: string;
  projects?: { id: number; title: string; tagline: string; coverImage: string }[];
}

export function CompanyPortal({
  initialOffers,
  initialTalents = [],
}: {
  initialOffers: OfferItem[];
  initialTalents?: TalentItem[];
}) {
  const [activeTab, setActiveTab] = useState<"recruter" | "publier" | "partenariat">("recruter");
  const [selectedTalent, setSelectedTalent] = useState<TalentItem | null>(null);
  const [skillSearch, setSkillSearch] = useState("");
  const [offers, setOffers] = useState<OfferItem[]>(initialOffers);
  const [talents, setTalents] = useState<TalentItem[]>(initialTalents);

  // Form for posting an offer
  const [offerForm, setOfferForm] = useState({
    companyName: "",
    contactPerson: "",
    email: "",
    phone: "",
    offerType: "stage",
    title: "",
    location: "Cotonou / Hybride",
    description: "",
    skillsRequired: "",
    deadline: "2026-12-31",
  });
  const [isPostingOffer, setIsPostingOffer] = useState(false);
  const [offerSuccess, setOfferSuccess] = useState(false);

  // Form for partnership
  const [partnerForm, setPartnerForm] = useState({
    companyName: "",
    contactName: "",
    email: "",
    phone: "",
    partnershipType: "Stage & Recrutement prioritaire",
    message: "",
  });
  const [partnerSuccess, setPartnerSuccess] = useState(false);

  // Filtres recruteur : formation, note minimale, disponibilité, tri.
  const [formationFilter, setFormationFilter] = useState("all");
  const [minStars, setMinStars] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"default" | "rating" | "name">("default");

  const availableFormations = [...new Set(talents.map((t) => t.formation))].sort((a, b) => a.localeCompare(b, "fr"));
  const availableStatuses = [...new Set(talents.map((t) => t.status))].sort((a, b) => a.localeCompare(b, "fr"));
  const hasActiveFilters = skillSearch.trim() !== "" || formationFilter !== "all" || minStars > 0 || statusFilter !== "all" || sortBy !== "default";

  const filteredTalents = talents
    .filter((t) => {
      if (formationFilter !== "all" && t.formation !== formationFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if ((t.starRating ?? 1) < minStars) return false;
      if (!skillSearch.trim()) return true;
      const q = skillSearch.toLowerCase();
      return (
        t.skills.some((s) => s.toLowerCase().includes(q)) ||
        t.formation.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === "rating") return (b.starRating ?? 1) - (a.starRating ?? 1) || a.name.localeCompare(b.name, "fr");
      if (sortBy === "name") return a.name.localeCompare(b.name, "fr");
      return 0;
    });

  const resetFilters = () => {
    setSkillSearch("");
    setFormationFilter("all");
    setMinStars(0);
    setStatusFilter("all");
    setSortBy("default");
  };

  // Entreprises qui recrutent via la plateforme (données réelles des offres publiées).
  const partnerCompanies = (() => {
    const map = new Map<string, number>();
    for (const o of offers) map.set(o.companyName, (map.get(o.companyName) || 0) + 1);
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "fr"));
  })();

  const handlePostOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPostingOffer(true);
    try {
      const res = await fetch("/api/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(offerForm),
      });
      const data = await res.json();
      if (res.ok) {
        setOffers([data.offer, ...offers]);
        setOfferSuccess(true);
        setOfferForm({
          companyName: "",
          contactPerson: "",
          email: "",
          phone: "",
          offerType: "stage",
          title: "",
          location: "Cotonou / Hybride",
          description: "",
          skillsRequired: "",
          deadline: "2026-12-31",
        });
      }
    } finally {
      setIsPostingOffer(false);
    }
  };

  const [isSubmittingPartner, setIsSubmittingPartner] = useState(false);

  const handlePartnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingPartner(true);
    try {
      const res = await fetch("/api/partnerships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(partnerForm),
      });
      const data = await res.json();
      if (res.ok) {
        setPartnerSuccess(true);
        setPartnerForm({
          companyName: "",
          contactName: "",
          email: "",
          phone: "",
          partnershipType: "Stage & Recrutement prioritaire",
          message: "",
        });
      } else {
        console.error("POST /api/partnerships error:", data.error);
      }
    } catch (error) {
      console.error("POST /api/partnerships error:", error);
    } finally {
      setIsSubmittingPartner(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Navigation tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--color-fc-gray-light)] text-xs font-bold pb-1">
        <button
          onClick={() => setActiveTab("recruter")}
          className={`px-4 py-3 border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "recruter"
              ? "border-blue-600 text-[var(--color-fc-primary)]"
              : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
          }`}
        >
          <Search className="w-4 h-4" />
          <span>Trouver un talent</span>
        </button>

        <button
          onClick={() => setActiveTab("publier")}
          className={`px-4 py-3 border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "publier"
              ? "border-blue-600 text-[var(--color-fc-primary)]"
              : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Déposer une offre ({offers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("partenariat")}
          className={`px-4 py-3 border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "partenariat"
              ? "border-blue-600 text-[var(--color-fc-primary)]"
              : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
          }`}
        >
          <Handshake className="w-4 h-4" />
          <span>Devenir Entreprise Partenaire</span>
        </button>
      </div>

      {/* TAB 1: RECRUTER UN ÉTUDIANT */}
      {activeTab === "recruter" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white p-5 rounded-[1.5rem] border border-[var(--color-fc-gray-light)]  flex flex-col sm:flex-row items-center gap-4">
            <div className="relative w-full sm:flex-1">
              <Search className="w-4 h-4 text-[var(--color-fc-gray-mid)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher par compétence (ex: React, Python, Drone, Figma, Node...)"
                value={skillSearch}
                onChange={(e) => setSkillSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[var(--color-fc-gray-light)] text-xs focus:ring-2 focus:ring-[var(--color-fc-primary)]/15"
              />
            </div>
            <span className="text-xs text-[var(--color-fc-gray-mid)] font-semibold self-start sm:self-auto">
              {filteredTalents.length} profil(s) certifié(s)
            </span>
          </div>

          {/* Filtres recruteur */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={formationFilter}
              onChange={(e) => setFormationFilter(e.target.value)}
              aria-label="Filtrer par formation"
              className="rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-3 py-2.5 font-semibold text-[var(--color-fc-black)]"
            >
              <option value="all">Toutes les formations</option>
              {availableFormations.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <select
              value={minStars}
              onChange={(e) => setMinStars(Number(e.target.value))}
              aria-label="Note minimale"
              className="rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-3 py-2.5 font-semibold text-[var(--color-fc-black)]"
            >
              <option value={0}>Toutes les notes</option>
              <option value={2}>2 étoiles et +</option>
              <option value={3}>3 étoiles et +</option>
              <option value={4}>4 étoiles et +</option>
              <option value={5}>5 étoiles uniquement</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filtrer par disponibilité"
              className="rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-3 py-2.5 font-semibold text-[var(--color-fc-black)]"
            >
              <option value="all">Toutes disponibilités</option>
              {availableStatuses.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "default" | "rating" | "name")}
              aria-label="Trier les profils"
              className="rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-3 py-2.5 font-semibold text-[var(--color-fc-black)]"
            >
              <option value="default">Tri : pertinence</option>
              <option value="rating">Tri : note décroissante</option>
              <option value="name">Tri : nom A-Z</option>
            </select>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-3 py-2.5 font-bold text-[var(--color-fc-primary)] hover:border-[var(--color-fc-primary)]/40"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredTalents.length === 0 ? (
              <div className="col-span-full p-10 rounded-[1.5rem] bg-white border border-[var(--color-fc-gray-light)] text-center space-y-2">
                <Building className="w-8 h-8 text-[var(--color-fc-gray-mid)]/35 mx-auto" />
                <p className="text-sm font-bold text-[var(--color-fc-black)]">Aucun profil ne correspond à votre recherche</p>
                <p className="text-xs text-[var(--color-fc-gray-mid)] max-w-md mx-auto">
                  {hasActiveFilters
                    ? "Essayez d'élargir vos filtres (formation, note minimale, disponibilité) ou réinitialisez la recherche."
                    : "Notre vivier de talents se constitue au fil des validations de dossiers. Revenez bientôt : chaque profil activé par l'administration apparaîtra ici."}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-2 rounded-xl bg-[var(--color-fc-deep)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)]"
                  >
                    Réinitialiser les filtres
                  </button>
                )}
              </div>
            ) : (
              filteredTalents.map((t, idx) => (
              <div
                key={idx}
                className="p-6 rounded-[1.5rem] bg-white border border-[var(--color-fc-gray-light)]  space-y-4 hover:border-blue-300 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {t.photoUrl && (
                      <Image
                        src={t.photoUrl}
                        alt={`Photo de ${t.name}`}
                        width={56}
                        height={56}
                        unoptimized
                        className="w-14 h-14 rounded-full object-cover border-2 border-blue-100"
                      />
                    )}
                    <div>
                    {(t.matricule || t.promotion) && (
                      <span className="text-[10px] font-mono text-[var(--color-fc-gray-mid)] font-bold block">
                        {t.matricule || t.promotion}
                      </span>
                    )}
                    <h3 className="text-lg font-bold text-[var(--color-fc-black)]">{t.name}</h3>
                    <p className="text-xs text-[var(--color-fc-primary)] font-semibold">{t.formation}</p>
                    <StarRating value={t.starRating ?? 1} />
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {t.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedTalent(t)}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)] transition-colors"
                    >
                      Voir le profil
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-[var(--color-fc-gray-mid)] block">
                    Compétences validées :
                  </span>
                  {t.skills.length === 0 ? (
                    <p className="text-[11px] italic text-[var(--color-fc-gray-mid)]">Aucun module validé pour le moment</p>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {t.skills.map((sk, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded text-[11px] font-bold bg-[var(--color-fc-bg)] text-[var(--color-fc-black)]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {t.projects && t.projects.length > 0 && (
                  <div className="rounded-xl bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] p-3 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)] block">
                      Projets publiés ({t.projects.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {t.projects.map((p) => (
                        <a
                          key={p.id}
                          href="/projets-etudiants"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[var(--color-fc-gray-light)] px-2 py-1 text-[11px] font-bold text-[var(--color-fc-black)] hover:border-[var(--color-fc-primary)]/40"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.coverImage} alt="" className="h-5 w-7 rounded object-cover" />
                          {p.title}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-[var(--color-fc-gray-light)] flex items-center justify-between text-xs">
                  <span className="text-[var(--color-fc-gray-mid)] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[var(--color-fc-gray-mid)]" /> {t.campus}
                  </span>
                  <a
                    href={t.cvUrl || "mailto:contact@futurcraftinstitut.com?subject=Demande de mise en relation profil FuturCraft"}
                    target={t.cvUrl ? "_blank" : undefined}
                    rel={t.cvUrl ? "noreferrer" : undefined}
                    download={t.cvUrl ? true : undefined}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-[var(--color-fc-primary)] bg-[var(--color-fc-surface)] hover:bg-blue-100 transition-colors"
                  >
                    {t.cvUrl ? "Télécharger le CV →" : "Demander le CV complet →"}
                  </a>
                </div>
              </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PUBLIER UNE OFFRE */}
      {activeTab === "publier" && (
        <div className="space-y-8 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Form */}
            <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-[1.75rem] border border-[var(--color-fc-gray-light)]  space-y-5">
              <div>
                <h3 className="text-xl font-bold text-[var(--color-fc-black)]">Publier une Offre Gratuite</h3>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">
                  Votre offre sera diffusée auprès des promotions d&apos;étudiants et du réseau alumni.
                </p>
              </div>

              {offerSuccess && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Votre offre a été enregistrée et publiée avec succès !</span>
                </div>
              )}

              <form onSubmit={handlePostOffer} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-[var(--color-fc-black)] mb-1">Nom de l&apos;Entreprise *</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: Tech Solutions Bénin"
                      value={offerForm.companyName}
                      onChange={(e) => setOfferForm({ ...offerForm, companyName: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--color-fc-black)] mb-1">Personne contact *</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: Sarah K."
                      value={offerForm.contactPerson}
                      onChange={(e) => setOfferForm({ ...offerForm, contactPerson: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-[var(--color-fc-black)] mb-1">Email recruteur *</label>
                    <input
                      type="email"
                      required
                      placeholder="rh@entreprise.com"
                      value={offerForm.email}
                      onChange={(e) => setOfferForm({ ...offerForm, email: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--color-fc-black)] mb-1">Téléphone / WhatsApp</label>
                    <input
                      type="text"
                      placeholder="+229 ..."
                      value={offerForm.phone}
                      onChange={(e) => setOfferForm({ ...offerForm, phone: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-[var(--color-fc-black)] mb-1">Type d&apos;opportunité *</label>
                    <select
                      value={offerForm.offerType}
                      onChange={(e) => setOfferForm({ ...offerForm, offerType: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)] bg-white"
                    >
                      <option value="stage">Stage professionnel (3 à 6 mois)</option>
                      <option value="emploi">Emploi (CDI / CDD)</option>
                      <option value="freelance">Mission Freelance</option>
                      <option value="alternance">Alternance</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--color-fc-black)] mb-1">Intitulé du poste *</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: Développeur React / Next.js Junior"
                      value={offerForm.title}
                      onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Compétences attendues *</label>
                  <input
                    type="text"
                    required
                    placeholder="ex: React, Git, Tailwind, sens du détail"
                    value={offerForm.skillsRequired}
                    onChange={(e) => setOfferForm({ ...offerForm, skillsRequired: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Description du poste et missions</label>
                  <textarea
                    rows={3}
                    placeholder="Détaillez les projets sur lesquels l'étudiant interviendra..."
                    value={offerForm.description}
                    onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isPostingOffer}
                    className="w-full py-3 rounded-xl text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)]  transition-all flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isPostingOffer ? "Publication..." : "Publier l'offre d'embauche"}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* List of current published offers */}
            <div className="lg:col-span-5 space-y-4">
              <h3 className="text-base font-bold text-[var(--color-fc-black)]">Offres Récemment Déposées</h3>
              <div className="space-y-3">
                {offers.map((off) => (
                  <div
                    key={off.id}
                    className="p-4 rounded-[1.5rem] bg-white border border-[var(--color-fc-gray-light)]  space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[var(--color-fc-primary)] text-[11px] uppercase tracking-wider">
                        {off.offerType}
                      </span>
                      <span className="text-[10px] text-[var(--color-fc-gray-mid)]">{off.location}</span>
                    </div>
                    <h4 className="font-bold text-[var(--color-fc-black)] text-sm">{off.title}</h4>
                    <p className="text-[var(--color-fc-gray-mid)] text-[11px] line-clamp-2">{off.description}</p>
                    <div className="pt-2 border-t border-[var(--color-fc-gray-light)] flex items-center justify-between text-[10px] text-[var(--color-fc-gray-mid)]">
                      <span>Entreprise : <strong>{off.companyName}</strong></span>
                      <span>Contact : {off.email}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DEVENIR PARTENAIRE */}
      {activeTab === "partenariat" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="max-w-2xl mx-auto bg-white p-6 sm:p-10 rounded-[1.75rem] border border-[var(--color-fc-gray-light)]  space-y-5">
            <div>
              <span className="text-xs font-bold text-[var(--color-fc-primary)] bg-[var(--color-fc-surface)] px-2.5 py-1 rounded">
                Alliance Stratégique
              </span>
              <h3 className="text-2xl font-bold text-[var(--color-fc-black)] mt-2">
                Devenir Entreprise Partenaire de FuturCraft
              </h3>
              <p className="text-xs text-[var(--color-fc-gray-mid)] mt-1 leading-relaxed">
                Participez à la co-conception de programmes pédagogiques sur mesure, proposez des défis réels à nos hackathons et recrutez en priorité les meilleurs majors de promotion.
              </p>
            </div>

            {partnerSuccess ? (
              <div className="p-6 rounded-[1.5rem] bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-[var(--color-fc-black)] text-sm">Demande de partenariat transmise !</h4>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">
                  Notre direction des relations entreprises vous contactera sous 48h ouvrées.
                </p>
              </div>
            ) : (
              <form onSubmit={handlePartnerSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-[var(--color-fc-black)] mb-1">Raison sociale *</label>
                    <input
                      type="text"
                      required
                      placeholder="Nom de la société"
                      value={partnerForm.companyName}
                      onChange={(e) => setPartnerForm({ ...partnerForm, companyName: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--color-fc-black)] mb-1">Nom du Dirigeant / DRH *</label>
                    <input
                      type="text"
                      required
                      placeholder="Prénom et Nom"
                      value={partnerForm.contactName}
                      onChange={(e) => setPartnerForm({ ...partnerForm, contactName: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-[var(--color-fc-black)] mb-1">Email professionnel *</label>
                    <input
                      type="email"
                      required
                      placeholder="contact@societe.com"
                      value={partnerForm.email}
                      onChange={(e) => setPartnerForm({ ...partnerForm, email: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--color-fc-black)] mb-1">Téléphone *</label>
                    <input
                      type="text"
                      required
                      placeholder="+229 ..."
                      value={partnerForm.phone}
                      onChange={(e) => setPartnerForm({ ...partnerForm, phone: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Type de partenariat souhaité</label>
                  <select
                    value={partnerForm.partnershipType}
                    onChange={(e) => setPartnerForm({ ...partnerForm, partnershipType: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)] bg-white"
                  >
                    <option value="Stage & Recrutement prioritaire">Stage &amp; Recrutement prioritaire</option>
                    <option value="Sponsoring Hackathon & Projets">Sponsoring Hackathon &amp; Projets réels</option>
                    <option value="Formation continue des salariés">Formation continue des salariés sur mesure</option>
                    <option value="Don d'équipements technologiques">Don d&apos;équipements technologiques</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Message d&apos;accompagnement</label>
                  <textarea
                    rows={3}
                    placeholder="Présentez vos attentes..."
                    value={partnerForm.message}
                    onChange={(e) => setPartnerForm({ ...partnerForm, message: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmittingPartner}
                    className="w-full py-3 rounded-xl text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)] disabled:opacity-60 disabled:cursor-not-allowed  transition-all"
                  >
                    {isSubmittingPartner
                      ? "Envoi en cours..."
                      : "Transmettre notre proposition de partenariat"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Entreprises qui recrutent via FuturCraft (données réelles des offres publiées) */}
      {partnerCompanies.length > 0 && (
        <section className="space-y-4 rounded-[1.5rem] border border-[var(--color-fc-gray-light)] bg-white p-6">
          <div>
            <h3 className="text-base font-black text-[var(--color-fc-black)]">Elles recrutent nos talents</h3>
            <p className="mt-1 text-xs text-[var(--color-fc-gray-mid)]">
              Entreprises ayant déposé des offres de stage, d&apos;emploi ou de freelance sur la plateforme.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {partnerCompanies.map((c) => (
              <span
                key={c.name}
                title={`${c.count} offre(s) publiée(s)`}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-3 py-2"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-fc-deep)] text-[11px] font-black text-white">
                  {c.name.trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("") || "?"}
                </span>
                <span className="text-xs font-bold text-[var(--color-fc-black)]">{c.name}</span>
                <span className="rounded-full bg-white border border-[var(--color-fc-gray-light)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-fc-gray-mid)]">
                  {c.count} offre{c.count > 1 ? "s" : ""}
                </span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Témoignages d'alumni recrutés (mêmes témoignages publiés sur la page d'accueil) */}
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-black text-[var(--color-fc-black)]">Des compétences prouvées sur le terrain</h3>
          <p className="mt-1 text-xs text-[var(--color-fc-gray-mid)]">
            Nos alumni témoignent de leur insertion professionnelle après la formation.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              name: "Carmel DANGBEGNON",
              role: "Prompt Engineer — Cotonou",
              avatar: "/images/carmel.jpg",
              quote: "J'ai commencé sans rien connaître au code. Aujourd'hui je bosse sur des prompts et des workflows IA pour une boîte à Cotonou. Le plus dur, c'était les premières semaines, mais les mentors ne lâchent pas.",
            },
            {
              name: "Onesim Graça Ema-Ayé",
              role: "Développeur web — CDD décroché en stage de fin de formation",
              avatar: "/images/wiliam.jpg",
              quote: "Au début je pensais que le web c'était juste du HTML. J'ai découvert les APIs, les bases de données, le déploiement. Le stage de fin de formation m'a permis de décrocher un CDD.",
            },
            {
              name: "Cédric Magloire AKOFODJI",
              role: "Consultant numérique",
              avatar: "/images/cedric.jpg",
              quote: "Je ne suis pas devenu expert en 6 mois, mais j'ai acquis des bases solides et un réseau. Les contacts avec les entreprises partenaires ont été utiles pour la suite.",
            },
          ].map((t) => (
            <figure key={t.name} className="rounded-[1.5rem] border border-[var(--color-fc-gray-light)] bg-white p-5 space-y-3">
              <blockquote className="text-xs leading-5 text-[var(--color-fc-gray-mid)]">« {t.quote} »</blockquote>
              <figcaption className="flex items-center gap-2.5 border-t border-[var(--color-fc-gray-light)] pt-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.avatar} alt={t.name} className="h-9 w-9 rounded-full object-cover" />
                <span>
                  <span className="block text-xs font-bold text-[var(--color-fc-black)]">{t.name}</span>
                  <span className="block text-[11px] font-semibold text-[var(--color-fc-primary)]">{t.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* FICHE PROFIL COMPLÈTE (bouton « Voir le profil ») */}
      {selectedTalent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
          <div className="mobile-sheet max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-6 sm:p-8 space-y-5 animate-in zoom-in-95 duration-200 safe-bottom">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {selectedTalent.photoUrl ? (
                  <Image
                    src={selectedTalent.photoUrl}
                    alt={`Photo de ${selectedTalent.name}`}
                    width={72}
                    height={72}
                    unoptimized
                    className="h-[72px] w-[72px] rounded-full object-cover border-2 border-blue-100"
                  />
                ) : (
                  <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[var(--color-fc-bg)] border-2 border-[var(--color-fc-gray-light)] font-display text-2xl font-extrabold text-[var(--color-fc-primary)]">
                    {selectedTalent.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  {selectedTalent.matricule && (
                    <span className="block font-mono text-[11px] font-bold text-[var(--color-fc-gray-mid)]">{selectedTalent.matricule}</span>
                  )}
                  <h3 className="text-xl font-black text-[var(--color-fc-black)]">{selectedTalent.name}</h3>
                  <p className="text-sm font-semibold text-[var(--color-fc-primary)]">{selectedTalent.formation}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <StarRating value={selectedTalent.starRating ?? 1} className="h-5 w-5" />
                    <span className="text-[11px] font-bold text-[var(--color-fc-gray-mid)]">
                      {selectedTalent.starRating ?? 1} étoile(s) sur 5
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTalent(null)}
                aria-label="Fermer la fiche profil"
                className="rounded-lg border border-[var(--color-fc-gray-light)] p-2 text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 border border-emerald-200">
                {selectedTalent.status}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-fc-bg)] px-2.5 py-1 font-semibold text-[var(--color-fc-gray-mid)] border border-[var(--color-fc-gray-light)]">
                <MapPin className="h-3.5 w-3.5" /> {selectedTalent.campus}
              </span>
              {selectedTalent.cvUrl && (
                <a
                  href={selectedTalent.cvUrl}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-fc-deep)] px-3 py-1.5 font-bold text-white hover:bg-[var(--color-fc-primary)]"
                >
                  <Download className="h-3.5 w-3.5" /> Télécharger le CV
                </a>
              )}
            </div>

            <div className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">Compétences validées</h4>
              {selectedTalent.skills.length === 0 ? (
                <p className="text-xs italic text-[var(--color-fc-gray-mid)]">Aucun module validé pour le moment.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedTalent.skills.map((sk, i) => (
                    <span key={i} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {sk}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {(selectedTalent.galleryImages?.length ?? 0) > 0 && (
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">À l&apos;œuvre — photos de pratique</h4>
                <div className="grid grid-cols-3 gap-2">
                  {selectedTalent.galleryImages!.map((url, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={url} alt={`Pratique de ${selectedTalent.name} (${i + 1})`} className="aspect-[4/3] w-full rounded-xl object-cover border border-[var(--color-fc-gray-light)]" />
                  ))}
                </div>
              </div>
            )}

            {selectedTalent.practiceVideoUrl && (
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">À l&apos;œuvre — vidéo de pratique</h4>
                <video src={selectedTalent.practiceVideoUrl} controls playsInline preload="metadata" className="w-full max-h-80 rounded-xl border border-[var(--color-fc-gray-light)] bg-black" />
              </div>
            )}

            {selectedTalent.projects && selectedTalent.projects.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">Projets publiés</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTalent.projects.map((p) => (
                    <a key={p.id} href="/projets-etudiants" className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] px-2 py-1 text-[11px] font-bold text-[var(--color-fc-black)] hover:border-[var(--color-fc-primary)]/40">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.coverImage} alt="" className="h-5 w-7 rounded object-cover" />
                      {p.title}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <a
              href="mailto:contact@futurcraftinstitut.com?subject=Demande de mise en relation profil FuturCraft"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-fc-deep)] py-3 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)]"
            >
              Demander une mise en relation <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
