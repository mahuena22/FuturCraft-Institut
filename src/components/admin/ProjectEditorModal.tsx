"use client";

import { useRef, useState } from "react";
import {
  Upload,
  Image as ImageIcon,
  Link2,
  Plus,
  X,
  ExternalLink,
  Code2,
  Star,
  Loader2,
  FileImage,
} from "lucide-react";

export interface ProjectEditorStudent {
  id: number;
  firstName: string;
  lastName: string;
  studentNumber: string;
  formationTitle?: string;
}

export interface ProjectEditorItem {
  id?: number;
  studentId: number | null;
  title: string;
  tagline: string;
  description: string;
  coverImage: string;
  galleryImages?: string | string[] | null;
  technologies: string;
  projectUrl: string | null;
  githubUrl: string | null;
  isFeatured?: boolean | null;
}

const SUGGESTED_SKILLS = [
  "React",
  "Next.js",
  "TypeScript",
  "Node.js",
  "Python",
  "Figma",
  "MySQL",
  "Linux",
  "Réseau",
  "Cybersécurité",
  "Montage vidéo",
  "Photographie",
];

const MAX_GALLERY = 6;

function parseList(value: string | string[] | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function ProjectEditorModal({
  students,
  project,
  onClose,
  onSaved,
  mode = "admin",
  uploadEndpoint = "/api/admin/upload",
  saveEndpoint,
  successMessage,
}: {
  students: ProjectEditorStudent[];
  project?: ProjectEditorItem | null;
  onClose: () => void;
  onSaved: (saved: any, isEdit: boolean) => void;
  mode?: "admin" | "student";
  uploadEndpoint?: string;
  saveEndpoint?: string;
  successMessage?: string;
}) {
  const isStudent = mode === "student";
  const isEdit = Boolean(project?.id);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [studentId, setStudentId] = useState<string>(
    String(project?.studentId || students[0]?.id || "")
  );
  const [title, setTitle] = useState(project?.title || "");
  const [tagline, setTagline] = useState(project?.tagline || "");
  const [description, setDescription] = useState(project?.description || "");
  const [skills, setSkills] = useState<string[]>(parseList(project?.technologies));
  const [skillInput, setSkillInput] = useState("");
  const [coverImage, setCoverImage] = useState(project?.coverImage || "");
  const [galleryImages, setGalleryImages] = useState<string[]>(parseList(project?.galleryImages));
  const [coverUrlInput, setCoverUrlInput] = useState("");
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [projectUrl, setProjectUrl] = useState(project?.projectUrl || "");
  const [githubUrl, setGithubUrl] = useState(project?.githubUrl || "");
  const [isFeatured, setIsFeatured] = useState(project?.isFeatured !== false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const addSkill = (raw: string) => {
    const value = raw.trim().replace(/,$/, "");
    if (!value || skills.length >= 8) return;
    if (skills.some((s) => s.toLowerCase() === value.toLowerCase())) return;
    setSkills((current) => [...current, value]);
    setSkillInput("");
  };

  const removeSkill = (skill: string) =>
    setSkills((current) => current.filter((s) => s !== skill));

  const uploadFile = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append("kind", "project");
    fd.append("file", file);
    const res = await fetch(uploadEndpoint, { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) {
      throw new Error(data.error || `Échec de l'envoi de ${file.name}`);
    }
    return data.url;
  };

  const handleCoverFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      setCoverImage(await uploadFile(file));
    } catch (e: any) {
      setError(e?.message || "Impossible d'importer l'image.");
    } finally {
      setUploading(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  };

  const handleGalleryFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError("");
    setUploading(true);
    try {
      const room = MAX_GALLERY - galleryImages.length;
      const selected = Array.from(files).slice(0, Math.max(0, room));
      const urls = await Promise.all(selected.map(uploadFile));
      setGalleryImages((current) => [...current, ...urls].slice(0, MAX_GALLERY));
    } catch (e: any) {
      setError(e?.message || "Impossible d'importer les images.");
    } finally {
      setUploading(false);
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!studentId) return setError("Sélectionnez un étudiant validé.");
    if (!title.trim()) return setError("Le titre du projet est requis.");
    if (!tagline.trim()) return setError("Le rôle / résumé est requis.");
    if (!description.trim()) return setError("La description est requise.");
    if (!coverImage.trim()) return setError("Importez ou indiquez une image de couverture.");
    if (skills.length === 0) return setError("Ajoutez au moins une compétence (livrable).");

    const payload = {
      studentId: Number(studentId),
      title: title.trim(),
      tagline: tagline.trim(),
      description: description.trim(),
      coverImage: coverImage.trim(),
      galleryImages,
      technologies: skills,
      projectUrl: projectUrl.trim(),
      githubUrl: githubUrl.trim(),
      isFeatured,
    };

    setSaving(true);
    try {
      const endpoint =
        saveEndpoint ||
        (isStudent
          ? isEdit
            ? `/api/student-projects/${project?.id}`
            : "/api/student-projects"
          : isEdit
          ? `/api/admin/projects/${project?.id}`
          : "/api/admin/projects");
      const res = await fetch(endpoint, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Impossible d'enregistrer le projet.");
      onSaved(data.project || payload, isEdit);
      if (successMessage) window.alert(successMessage);
    } catch (err: any) {
      setError(err?.message || "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-fc-deep)]/60 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-[var(--color-fc-gray-light)] bg-white p-5 sm:p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-fc-gray-light)] pb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--color-fc-primary)]">
              {isStudent ? "Mon portfolio étudiant" : "Portfolio étudiant"}
            </span>
            <h3 className="mt-1 text-lg font-bold text-[var(--color-fc-black)]">
              {isStudent
                ? isEdit ? "Modifier mon projet" : "Soumettre un nouveau projet"
                : isEdit ? "Modifier le projet" : "Ajouter un projet étudiant"}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-fc-gray-mid)]">
              {isStudent
                ? "Titre, rôle, description, compétences, images et liens. Votre projet sera examiné par l'administration avant d'apparaître sur la galerie publique."
                : "Même principe qu'Upwork : titre, rôle, description, compétences, médias et liens, puis aperçu avant publication."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-xl border border-[var(--color-fc-gray-light)] p-2 text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="space-y-5">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            {/* 1. Étudiant (admin uniquement) */}
            {!isStudent && (
              <section className="space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-fc-gray-mid)]">
                  1 · Étudiant concerné *
                </h4>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--color-fc-primary)]"
                >
                  <option value="">— Choisir un étudiant validé —</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.firstName} {s.lastName} — {s.studentNumber}
                      {s.formationTitle ? ` · ${s.formationTitle}` : ""}
                    </option>
                  ))}
                </select>
                {students.length === 0 && (
                  <p className="text-[11px] text-rose-600">
                    Aucun étudiant validé. Validez d&apos;abord un dossier dans l&apos;onglet « Validations ».
                  </p>
                )}
              </section>
            )}

            {/* 2. Détails */}
            <section className="space-y-3">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-fc-gray-mid)]">
                2 · Détails du projet
              </h4>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-[var(--color-fc-black)]">
                  Titre du projet * <span className="font-normal text-[var(--color-fc-gray-mid)]">(max 70 caractères)</span>
                </span>
                <input
                  value={title}
                  maxLength={70}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex. Plateforme de réservation pour clinic dentaire"
                  className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--color-fc-primary)]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-[var(--color-fc-black)]">
                  Rôle / Résumé * <span className="font-normal text-[var(--color-fc-gray-mid)]">(une phrase)</span>
                </span>
                <input
                  value={tagline}
                  maxLength={120}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Ex. Développement fullstack & interface administrateur"
                  className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--color-fc-primary)]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-[var(--color-fc-black)]">
                  Description / Étude de cas *
                </span>
                <textarea
                  value={description}
                  rows={4}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Besoin du client, solution apportée, résultats obtenus…"
                  className="w-full resize-y rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--color-fc-primary)]"
                />
              </label>
            </section>

            {/* 3. Compétences */}
            <section className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-fc-gray-mid)]">
                3 · Compétences & livrables * <span className="font-normal normal-case">(max 8)</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-fc-surface)] px-2.5 py-1 text-xs font-bold text-[var(--color-fc-primary)]"
                  >
                    {skill}
                    <button type="button" onClick={() => removeSkill(skill)} aria-label={`Retirer ${skill}`}>
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addSkill(skillInput);
                    }
                  }}
                  placeholder="Ajouter une compétence puis Entrée"
                  className="flex-1 rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-3.5 py-2 text-sm outline-none focus:border-[var(--color-fc-primary)]"
                />
                <button
                  type="button"
                  onClick={() => addSkill(skillInput)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-fc-primary)]/30 px-3 py-2 text-xs font-bold text-[var(--color-fc-primary)] hover:bg-[var(--color-fc-surface)]"
                >
                  <Plus className="h-3.5 w-3.5" /> Ajouter
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SUGGESTED_SKILLS.filter((s) => !skills.includes(s)).slice(0, 8).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => addSkill(s)}
                    className="rounded-lg border border-[var(--color-fc-gray-light)] px-2 py-1 text-[11px] font-semibold text-[var(--color-fc-gray-mid)] hover:border-[var(--color-fc-primary)]/40 hover:text-[var(--color-fc-primary)]"
                  >
                    + {s}
                  </button>
                ))}
              </div>
            </section>

            {/* 4. Médias */}
            <section className="space-y-3">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-fc-gray-mid)]">
                4 · Images & médias
              </h4>

              <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-fc-black)]">
                    <FileImage className="h-4 w-4 text-[var(--color-fc-primary)]" />
                    Image de couverture *
                  </span>
                  {uploading && <Loader2 className="h-4 w-4 animate-spin text-[var(--color-fc-primary)]" />}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/heic,image/heif"
                    className="hidden"
                    onChange={(e) => void handleCoverFile(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => coverInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-fc-deep)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)] disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Importer une image
                  </button>
                  <span className="text-[11px] text-[var(--color-fc-gray-mid)]">JPG, PNG, WebP, HEIC · max 12 Mo</span>
                </div>
                <div className="flex gap-2">
                  <input
                    value={coverUrlInput}
                    onChange={(e) => setCoverUrlInput(e.target.value)}
                    placeholder="… ou coller une URL d'image (https://)"
                    className="flex-1 rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-3 py-2 text-xs outline-none focus:border-[var(--color-fc-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const v = coverUrlInput.trim();
                      if (v) { setCoverImage(v); setCoverUrlInput(""); }
                    }}
                    className="rounded-xl border border-[var(--color-fc-gray-light)] px-3 py-2 text-xs font-bold text-[var(--color-fc-black)] hover:border-[var(--color-fc-primary)]"
                  >
                    Utiliser
                  </button>
                </div>
                {coverImage && (
                  <div className="relative aspect-[16/8] w-full overflow-hidden rounded-xl border border-[var(--color-fc-gray-light)] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={coverImage} alt="Aperçu couverture" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setCoverImage("")}
                      className="absolute right-2 top-2 rounded-lg bg-white/95 p-1.5 text-rose-600 shadow-sm"
                      aria-label="Retirer la couverture"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-fc-black)]">
                    <ImageIcon className="h-4 w-4 text-[var(--color-fc-primary)]" />
                    Galerie / captures d&apos;écran <span className="font-normal text-[var(--color-fc-gray-mid)]">(optionnel, max {MAX_GALLERY})</span>
                  </span>
                </div>
                <input
                  ref={galleryInputRef}
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/heic,image/heif"
                  className="hidden"
                  onChange={(e) => void handleGalleryFiles(e.target.files)}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={uploading || galleryImages.length >= MAX_GALLERY}
                    onClick={() => galleryInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-fc-primary)]/30 bg-white px-3.5 py-2 text-xs font-bold text-[var(--color-fc-primary)] hover:bg-[var(--color-fc-surface)] disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" /> Importer des images
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    value={galleryUrlInput}
                    onChange={(e) => setGalleryUrlInput(e.target.value)}
                    placeholder="… ou ajouter une URL d'image"
                    className="flex-1 rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-3 py-2 text-xs outline-none focus:border-[var(--color-fc-primary)]"
                  />
                  <button
                    type="button"
                    disabled={galleryImages.length >= MAX_GALLERY}
                    onClick={() => {
                      const v = galleryUrlInput.trim();
                      if (v) {
                        setGalleryImages((cur) => [...cur, v].slice(0, MAX_GALLERY));
                        setGalleryUrlInput("");
                      }
                    }}
                    className="rounded-xl border border-[var(--color-fc-gray-light)] px-3 py-2 text-xs font-bold text-[var(--color-fc-black)] hover:border-[var(--color-fc-primary)] disabled:opacity-50"
                  >
                    Ajouter
                  </button>
                </div>
                {galleryImages.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {galleryImages.map((url, i) => (
                      <div key={`${url}-${i}`} className="relative aspect-square overflow-hidden rounded-lg border border-[var(--color-fc-gray-light)] bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt={`Média ${i + 1}`} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setGalleryImages((cur) => cur.filter((_, idx) => idx !== i))}
                          className="absolute right-1 top-1 rounded-md bg-white/95 p-1 text-rose-600 shadow-sm"
                          aria-label="Retirer cette image"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 5. Liens */}
            <section className="space-y-3">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-fc-gray-mid)]">
                5 · Liens externes
              </h4>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 flex items-center gap-1 text-xs font-bold text-[var(--color-fc-black)]">
                    <Link2 className="h-3.5 w-3.5 text-[var(--color-fc-primary)]" /> Démo / site du projet
                  </span>
                  <input
                    type="url"
                    value={projectUrl}
                    onChange={(e) => setProjectUrl(e.target.value)}
                    placeholder="https://mon-projet.bj"
                    className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--color-fc-primary)]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 flex items-center gap-1 text-xs font-bold text-[var(--color-fc-black)]">
                    <Code2 className="h-3.5 w-3.5 text-[var(--color-fc-primary)]" /> Code / Figma / Vidéo
                  </span>
                  <input
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/…"
                    className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-3 py-2 text-xs outline-none focus:border-[var(--color-fc-primary)]"
                  />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--color-fc-black)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-fc-primary)]"
                />
                <Star className="h-3.5 w-3.5 text-[var(--color-fc-primary)]" />
                Mettre ce projet en avant
              </label>
            </section>
          </div>

          {/* Aperçu en direct */}
          <aside className="space-y-3">
            <div className="sticky top-0 rounded-2xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--color-fc-gray-mid)]">
                  Aperçu public
                </span>
                <span className="text-[10px] font-bold text-[var(--color-fc-primary)]">En direct</span>
              </div>
              <div className="overflow-hidden rounded-xl border border-[var(--color-fc-gray-light)] bg-white">
                <div className="aspect-[16/10] bg-[var(--color-fc-surface)] relative">
                  {coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={coverImage} alt={title || "Aperçu"} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[var(--color-fc-gray-mid)]">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="space-y-2 p-3.5">
                  <h5 className="text-base font-black text-[var(--color-fc-black)]">
                    {title || "Titre du projet"}
                  </h5>
                  <p className="text-[11px] font-bold text-[var(--color-fc-primary)]">
                    {tagline || "Rôle / résumé"}
                  </p>
                  <p className="line-clamp-3 text-[11px] leading-5 text-[var(--color-fc-gray-mid)]">
                    {description || "La description apparaîtra ici."}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {skills.map((s) => (
                      <span
                        key={s}
                        className="rounded bg-[var(--color-fc-bg)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-fc-black)]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                  {(projectUrl || githubUrl) && (
                    <div className="flex flex-wrap gap-2 border-t border-[var(--color-fc-gray-light)] pt-2 text-[10px] font-bold text-[var(--color-fc-primary)]">
                      {projectUrl && <span className="inline-flex items-center gap-1"><ExternalLink className="h-3 w-3" /> Démo</span>}
                      {githubUrl && <span className="inline-flex items-center gap-1"><Code2 className="h-3 w-3" /> Code / Média</span>}
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={saving || uploading || students.length === 0}
                  className="w-full rounded-xl bg-[var(--color-fc-deep)] py-2.5 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)] disabled:opacity-50"
                >
                  {saving
                    ? "Enregistrement…"
                    : uploading
                    ? "Import des médias…"
                    : isStudent
                    ? isEdit ? "Soumettre à nouveau" : "Soumettre pour validation"
                    : isEdit ? "Enregistrer les modifications" : "Publier le projet"}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-white py-2.5 text-xs font-bold text-[var(--color-fc-black)] hover:border-[var(--color-fc-primary)]/30"
                >
                  Annuler
                </button>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
