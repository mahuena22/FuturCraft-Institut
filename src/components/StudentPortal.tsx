"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  BOURSE_POUR_ELLES_LABEL,
  BOURSE_POUR_ELLES_PAYABLE,
  isBoursePourEllesEligible,
  boursePourEllesEligibleLabels,
} from "@/lib/scholarship-math";
import {
  User,
  CreditCard,
  FileText,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Download,
  Printer,
  Smartphone,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Building,
  RefreshCw,
  LogOut,
  ChevronRight,
  Edit3,
  MapPin,
  Phone,
  Mail,
  Upload,
  Camera,
  Trash2,
  FolderGit2,
  Plus,
  Pencil,
} from "lucide-react";
import { ProjectEditorModal, type ProjectEditorItem } from "./admin/ProjectEditorModal";
import { getProfileCompleteness } from "@/lib/profile-completeness";

interface StudentData {
  student: {
    id: number;
    studentNumber: string;
    firstName: string;
    lastName: string;
    gender: string;
    birthDate: string | null;
    city: string | null;
    address: string | null;
    phone: string;
    whatsapp: string | null;
    email: string;
    avatarUrl: string | null;
    cvUrl: string | null;
    galleryImages?: string | null;
    practiceVideoUrl?: string | null;
    starRating?: number | null;
    moduleProgress?: string | null;
    formationStartDate?: string | null;
    candidateStatus?: string | null;
    previousYear?: string | null;
    previousStudentNumber?: string | null;
    studyLevel: string | null;
    status: string;
    totalAmount: number;
    paidAmount: number;
    remainingAmount: number;
    guardianName: string | null;
    guardianPhone: string | null;
    validationNote?: string | null;
    isScholarshipCandidate?: boolean;
    scholarshipStatus?: string | null;
    scholarshipType?: string | null;
    scholarshipProvider?: string | null;
    scholarshipPercent?: number | null;
    scholarshipPayableAmount?: number | null;
    scholarshipJustificationUrl?: string | null;
    scholarshipAdminNote?: string | null;
  };
  formation: {
    id: number;
    title: string;
    slug: string;
    duration: string;
    campus: string;
    mode: string;
    price: number;
    modules: string;
  } | null;
  promotion: {
    id: number;
    name: string;
    startDate: string;
    campus: string;
  } | null;
  schedules: {
    id: number;
    title: string;
    amount: number;
    dueDate: string;
    status: string;
    paidAt: string | null;
    transactionRef: string | null;
  }[];
  payments: {
    id: number;
    receiptNumber: string;
    amount: number;
    paymentMethod: string;
    transactionRef: string;
    status: string;
    notes: string | null;
    paidAt: string;
  }[];
  receipts: {
    id: number;
    receiptNumber: string;
    paymentId: number;
    verificationCode: string;
    issuedAt: string;
  }[];
  notifications: {
    id: number;
    title: string;
    message: string;
    type: string;
    isRead: boolean | null;
    createdAt: string | Date;
  }[];
  paymentRequests: {
    id: number;
    amount: number;
    method: string;
    phone: string;
    status: string;
    reference: string;
    createdAt: string | Date;
  }[];
}

export function StudentPortal({
  initialData,
}: {
  initialData: StudentData;
}) {
  const [data, setData] = useState<StudentData>(initialData);
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "paiements" | "recus" | "formation" | "documents" | "notifications" | "profil" | "projets"
  >("dashboard");

  // Student projects (submitted for admin approval)
  const [myProjects, setMyProjects] = useState<any[]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [projectEditorOpen, setProjectEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectEditorItem | null>(null);

  const loadMyProjects = async () => {
    try {
      const res = await fetch("/api/student-projects");
      if (res.ok) setMyProjects(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setProjectsLoaded(true);
    }
  };

  // Payment Modal State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedScheduleId, setSelectedScheduleId] = useState<number | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(60000);
  const [paymentMethod, setPaymentMethod] = useState<string>("MTN Mobile Money");
  const [momoNumber, setMomoNumber] = useState<string>(data.student.phone || "+229 ");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccessReceipt, setPaymentSuccessReceipt] = useState<string | null>(null);
  const [paymentRequestReference, setPaymentRequestReference] = useState<string | null>(null);

  // Receipt Modal State
  const [viewingReceipt, setViewingReceipt] = useState<{
    receiptNumber: string;
    amount: number;
    date: string;
    method: string;
    ref: string;
    verificationCode: string;
  } | null>(null);

  // Change requests (profile/payment changes need admin validation)
  const [changeRequests, setChangeRequests] = useState<any[]>([]);
  const [changeRequestsLoaded, setChangeRequestsLoaded] = useState(false);
  const [changeRequestOpen, setChangeRequestOpen] = useState(false);
  const [changeForm, setChangeForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    whatsapp: "",
    email: "",
    city: "",
    address: "",
    paymentNote: "",
  });
  const [isSubmittingChange, setIsSubmittingChange] = useState(false);
  const pendingChangeRequest = changeRequests.find((r) => r.status === "en_attente");

  // Scholarship (bourse) state
  const [scholarshipOpen, setScholarshipOpen] = useState(false);
  const [scholarshipType, setScholarshipType] = useState(
    data.student.scholarshipType || BOURSE_POUR_ELLES_LABEL
  );
  const [scholarshipProvider, setScholarshipProvider] = useState(data.student.scholarshipProvider || "");
  const [scholarshipFile, setScholarshipFile] = useState<File | null>(null);
  const [isDeclaringScholarship, setIsDeclaringScholarship] = useState(false);
  const [scholarshipMsg, setScholarshipMsg] = useState<string | null>(null);
  const bourseEligible = isBoursePourEllesEligible(data.formation?.slug);
  const [fedapayLoading, setFedapayLoading] = useState(false);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingCv, setIsUploadingCv] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);

  // Reload current student (authenticated session)
  const reloadStudent = async () => {
    try {
      const res = await fetch("/api/student-me");
      if (res.ok) {
        const updated = await res.json();
        setData(updated);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Logout
  const handleLogout = async () => {
    await fetch("/api/student-logout", { method: "POST" });
    window.location.href = "/espace-etudiant/connexion";
  };

  // Paiement en ligne : création d'une demande (validation par l'équipe)
  const handleExecutePayment = async () => {
    if (!paymentAmount || paymentAmount <= 0) return;
    setIsProcessingPayment(true);

    try {
      const res = await fetch("/api/payment-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: paymentAmount,
          method: paymentMethod,
          phone: momoNumber,
        }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Erreur de paiement");

      await reloadStudent();
      setIsProcessingPayment(false);
      setPaymentRequestReference(result.paymentRequest.reference);
    } catch (err: any) {
      alert(err.message || "Erreur lors du paiement");
      setIsProcessingPayment(false);
    }
  };

  // Mark notif as read
  const handleMarkNotifRead = async (notifId: number) => {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId: notifId }),
    });
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notifId ? { ...n, isRead: true } : n
      ),
    }));
  };

  // Change requests: load history + open pre-filled form
  const loadChangeRequests = async () => {
    try {
      const res = await fetch("/api/student-change-requests");
      if (res.ok) setChangeRequests(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setChangeRequestsLoaded(true);
    }
  };

  const openChangeRequestForm = () => {
    setChangeForm({
      firstName: data.student.firstName || "",
      lastName: data.student.lastName || "",
      phone: data.student.phone || "",
      whatsapp: data.student.whatsapp || "",
      email: data.student.email || "",
      city: data.student.city || "",
      address: data.student.address || "",
      paymentNote: "",
    });
    setChangeRequestOpen(true);
  };

  const handleSubmitChangeRequest = async () => {
    setIsSubmittingChange(true);
    try {
      const res = await fetch("/api/student-change-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changeForm),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || "Impossible d'envoyer la demande");
      setChangeRequestOpen(false);
      await loadChangeRequests();
      window.alert("Demande envoyée à l'administration. Vos informations seront mises à jour après validation.");
    } catch (e: any) {
      window.alert(e?.message || "Erreur lors de l'envoi");
    } finally {
      setIsSubmittingChange(false);
    }
  };

  // Upload avatar / CV (multipart → /api/student-upload)
  const handleUploadFile = async (kind: "avatar" | "cv", file: File) => {
    if (kind === "avatar") setIsUploadingAvatar(true);
    else setIsUploadingCv(true);
    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);
      const res = await fetch("/api/student-upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur lors de l'envoi du fichier");
      setProfileSaveSuccess(true);
      setTimeout(() => setProfileSaveSuccess(false), 3000);
      await reloadStudent();
    } catch (err: any) {
      alert(err.message || "Erreur lors de l'envoi du fichier");
    } finally {
      if (kind === "avatar") setIsUploadingAvatar(false);
      else setIsUploadingCv(false);
    }
  };

  // Portfolio « à l'œuvre » : photos supplémentaires (max 3) + vidéo de pratique.
  const galleryImages: string[] = (() => {
    try {
      const parsed = data.student.galleryImages ? JSON.parse(data.student.galleryImages) : [];
      return Array.isArray(parsed) ? parsed.map(String).filter(Boolean).slice(0, 3) : [];
    } catch {
      return [];
    }
  })();

  const handleUploadGallery = async (file: File) => {
    setIsUploadingGallery(true);
    try {
      const fd = new FormData();
      fd.append("kind", "gallery");
      fd.append("file", file);
      const res = await fetch("/api/student-upload", { method: "POST", body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de l'envoi de la photo");
      setProfileSaveSuccess(true);
      setTimeout(() => setProfileSaveSuccess(false), 3000);
      await reloadStudent();
    } catch (err: any) {
      alert(err.message || "Erreur lors de l'envoi de la photo");
    } finally {
      setIsUploadingGallery(false);
    }
  };

  const handleRemoveGalleryPhoto = async (url: string) => {
    if (!window.confirm("Supprimer cette photo de votre galerie ?")) return;
    try {
      const next = galleryImages.filter((u) => u !== url);
      const res = await fetch("/api/student-me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ galleryImages: next }),
      });
      if (!res.ok) throw new Error("Impossible de supprimer la photo");
      setData((prev: any) => ({
        ...prev,
        student: { ...prev.student, galleryImages: JSON.stringify(next) },
      }));
    } catch (e: any) {
      alert(e?.message || "Erreur lors de la suppression");
    }
  };

  const handleUploadVideo = async (file: File) => {
    setIsUploadingVideo(true);
    try {
      const fd = new FormData();
      fd.append("kind", "video");
      fd.append("file", file);
      const res = await fetch("/api/student-upload", { method: "POST", body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de l'envoi de la vidéo");
      setProfileSaveSuccess(true);
      setTimeout(() => setProfileSaveSuccess(false), 3000);
      await reloadStudent();
    } catch (err: any) {
      alert(err.message || "Erreur lors de l'envoi de la vidéo");
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleRemoveVideo = async () => {
    if (!window.confirm("Supprimer votre vidéo de pratique ?")) return;
    try {
      const res = await fetch("/api/student-me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ practiceVideoUrl: null }),
      });
      if (!res.ok) throw new Error("Impossible de supprimer la vidéo");
      setData((prev: any) => ({
        ...prev,
        student: { ...prev.student, practiceVideoUrl: null },
      }));
    } catch (e: any) {
      alert(e?.message || "Erreur lors de la suppression");
    }
  };

  const handleRemoveFile = async (kind: "avatar" | "cv") => {
    if (!window.confirm(kind === "avatar" ? "Supprimer votre photo de profil ?" : "Supprimer votre CV ?")) return;
    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("remove", "1");
      const res = await fetch("/api/student-upload", { method: "POST", body: fd });
      if (res.ok) await reloadStudent();
    } catch (e) {
      console.error(e);
    }
  };

  const handleFedapayPayment = async (amount: number, scheduleId?: number) => {
    setFedapayLoading(true);
    try {
      const res = await fetch("/api/payments/fedapay/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, scheduleId }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de l'initiation du paiement");
      if (d.paymentUrl) {
        window.location.href = d.paymentUrl;
      } else {
        throw new Error("URL de paiement manquante");
      }
    } catch (err: any) {
      alert(err?.message || "Erreur lors du paiement en ligne");
    } finally {
      setFedapayLoading(false);
    }
  };

  const handleDeclareScholarship = async () => {
    if (!scholarshipType.trim()) {
      setScholarshipMsg("Veuillez indiquer le type de bourse.");
      return;
    }
    setIsDeclaringScholarship(true);
    setScholarshipMsg(null);
    try {
      const fd = new FormData();
      fd.append("scholarshipType", scholarshipType.trim());
      if (scholarshipProvider.trim()) fd.append("scholarshipProvider", scholarshipProvider.trim());
      if (scholarshipFile) fd.append("justification", scholarshipFile);
      const res = await fetch("/api/student/scholarship", { method: "POST", body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de la déclaration");
      setScholarshipOpen(false);
      setScholarshipMsg("Déclaration envoyée. L'administration va l'examiner.");
      await reloadStudent();
    } catch (err: any) {
      setScholarshipMsg(err?.message || "Erreur lors de la déclaration");
    } finally {
      setIsDeclaringScholarship(false);
    }
  };

  // Financial calculations
  const total = data.student.totalAmount || 1;
  const paid = data.student.paidAmount || 0;
  const remaining = data.student.remainingAmount || 0;
  const progressPercent = Math.min(100, Math.round((paid / total) * 100));

  const unreadNotifsCount = data.notifications.filter((n) => !n.isRead).length;

  const nextPendingSchedule = data.schedules.find((s) => s.status === "en_attente");

  return (
    <div className="student-portal min-h-screen bg-[var(--color-fc-bg)] py-8">
      <div className="page-container space-y-6">
        {/* Session bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-3 text-xs shadow-sm">
          <div className="flex items-center gap-2 text-[var(--color-fc-gray-mid)]">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-medium">
              Session authentifiée — <span className="font-bold text-[var(--color-fc-black)]">{data.student.firstName} {data.student.lastName}</span>
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[var(--color-fc-gray-mid)] hover:text-rose-600 hover:bg-rose-50 border border-[var(--color-fc-gray-light)] hover:border-rose-200 transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            Se déconnecter
          </button>
        </div>

        {/* Bannière complétude du profil public (visible tant qu'il manque des éléments) */}
        {(() => {
          const comp = getProfileCompleteness(data.student);
          if (comp.isComplete) return null;
          return (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-amber-900">
                    Votre profil public est complété à {comp.percent}% ({comp.doneCount}/{comp.total})
                  </p>
                  <p className="mt-1 text-xs leading-5 text-amber-800">
                    Les recruteurs voient ces éléments sur la page Entreprises. Il vous reste :{" "}
                    <strong>{comp.missing.map((m) => m.label).join(", ")}</strong>.
                  </p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/70 border border-amber-200">
                    <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${comp.percent}%` }} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("profil")}
                  className="shrink-0 rounded-xl bg-[var(--color-fc-deep)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)]"
                >
                  Compléter mon profil
                </button>
              </div>
            </div>
          );
        })()}

        {/* Student Identity Card Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-[var(--color-fc-gray-light)] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-[var(--color-fc-primary)] bg-[var(--color-fc-bg)] sm:h-20 sm:w-20">
                {data.student.avatarUrl ? (
                  <Image
                    src={data.student.avatarUrl}
                    alt={data.student.firstName}
                    fill
                    sizes="80px"
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-display text-xl font-extrabold text-[var(--color-fc-primary)]">
                    {String(data.student.firstName || "").charAt(0).toUpperCase()}
                    {String(data.student.lastName || "").charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-black text-[var(--color-fc-black)]">
                    Bonjour {data.student.firstName} 👋
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {data.student.status === "actif"
                      ? "Étudiant actif"
                      : data.student.status === "preinscrit"
                      ? "Préinscrit"
                      : "Inscrit"}
                  </span>
                </div>

                <p className="text-sm font-semibold text-[var(--color-fc-primary)] mt-0.5">
                  {data.formation?.title || "Formation en cours"}
                </p>

                <div className="flex items-center gap-4 text-xs text-[var(--color-fc-gray-mid)] mt-1 flex-wrap">
                  <span className="font-mono font-bold text-[var(--color-fc-black)]">
                    Matricule : {data.student.studentNumber}
                  </span>
                  <span>•</span>
                  <span>{data.promotion?.name || "Session 2025"}</span>
                  <span>•</span>
                  <span>{data.formation?.campus || "Campus Cotonou"}</span>
                </div>

                {data.student.validationNote && (
                  <div className="mt-3 rounded-xl border border-[var(--color-fc-primary)]/20 bg-[var(--color-fc-surface)] px-4 py-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-fc-primary)]">
                      Note de l&apos;administration
                    </p>
                    <p className="mt-1 text-sm leading-6 text-[var(--color-fc-black)] whitespace-pre-line">
                      {data.student.validationNote}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick action: Pay now button */}
            {remaining > 0 && (
              <button
                onClick={() => {
                  setSelectedScheduleId(nextPendingSchedule?.id || null);
                  setPaymentAmount(nextPendingSchedule?.amount || 50000);
                  setShowPaymentModal(true);
                }}
                className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--color-fc-primary)] px-5 py-3 text-sm font-bold text-white  shadow-[var(--color-fc-primary)]/20 transition-all hover:bg-[var(--color-fc-deep)] sm:w-auto"
              >
                <CreditCard className="w-4 h-4" />
                <span>Régler une mensualité</span>
              </button>
            )}
          </div>

          {/* Financial Progress Bar (spec: Payé : 240 000 FCFA — Reste : 60 000 FCFA (80%)) */}
          <div className="mt-8 pt-6 border-t border-[var(--color-fc-gray-light)] space-y-3">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[var(--color-fc-gray-mid)]">Progression des frais :</span>
                <span className="text-[var(--color-fc-black)] font-extrabold">{progressPercent}%</span>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span>
                  Payé : <strong className="text-emerald-600">{paid.toLocaleString("fr-FR")} FCFA</strong>
                </span>
                <span className="text-[var(--color-fc-gray-mid)]/60">|</span>
                <span>
                  Reste à payer : <strong className="text-rose-600">{remaining.toLocaleString("fr-FR")} FCFA</strong>
                </span>
                <span className="text-[var(--color-fc-gray-mid)]/60">|</span>
                <span className="text-[var(--color-fc-gray-mid)]">
                  Total : {total.toLocaleString("fr-FR")} FCFA
                </span>
              </div>
            </div>

            <div className="w-full bg-[var(--color-fc-bg)] h-3 rounded-full overflow-hidden p-0.5 border border-[var(--color-fc-gray-light)]/60">
              <div
                className="h-full rounded-full bg-[var(--color-fc-primary)] transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Navigation Tabs (sticky + scroll-snap on mobile) */}
        <div className="tab-strip sticky-on-mobile flex items-center gap-2 overflow-x-auto rounded-2xl border border-[var(--color-fc-gray-light)] bg-white/95 px-2 pb-1 text-xs font-bold shadow-sm backdrop-blur-sm scrollbar-none">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "dashboard"
                ? "border-blue-600 text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <User className="w-4 h-4" />
            <span>Tableau de bord</span>
          </button>

          <button
            onClick={() => setActiveTab("paiements")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "paiements"
                ? "border-blue-600 text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Mes Paiements &amp; Échéances</span>
          </button>

          <button
            onClick={() => setActiveTab("recus")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "recus"
                ? "border-blue-600 text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Mes Reçus Officiels ({data.receipts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("documents")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "documents"
                ? "border-blue-600 text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Attestations &amp; Documents</span>
          </button>

          <button
            onClick={() => setActiveTab("formation")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "formation"
                ? "border-blue-600 text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Ma Formation</span>
          </button>

          <button
            onClick={() => { setActiveTab("projets"); void loadMyProjects(); }}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "projets"
                ? "border-blue-600 text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <FolderGit2 className="w-4 h-4" />
            <span>Mes Projets ({myProjects.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("notifications")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 relative ${
              activeTab === "notifications"
                ? "border-blue-600 text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Notifications</span>
            {unreadNotifsCount > 0 && (
              <span className="w-4 h-4 bg-rose-600 text-white rounded-full text-[10px] flex items-center justify-center">
                {unreadNotifsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => { setActiveTab("profil"); void loadChangeRequests(); }}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "profil"
                ? "border-blue-600 text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <Edit3 className="w-4 h-4" />
            <span>Mon Profil</span>
            {pendingChangeRequest && (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                1 en attente
              </span>
            )}
          </button>
        </div>

        {/* TAB 1: DASHBOARD */}
        {activeTab === "dashboard" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* 3 Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-[var(--color-fc-gray-light)]  space-y-2">
                <span className="text-xs font-bold text-[var(--color-fc-gray-mid)] uppercase tracking-wider block">
                  Montant Déjà Réglé
                </span>
                <div className="text-2xl sm:text-3xl font-black text-emerald-600">
                  {paid.toLocaleString("fr-FR")} <span className="text-xs font-bold text-[var(--color-fc-gray-mid)]">FCFA</span>
                </div>
                <span className="text-xs text-[var(--color-fc-gray-mid)] block">
                  {data.payments.length} versement(s) validé(s)
                </span>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-[var(--color-fc-gray-light)]  space-y-2">
                <span className="text-xs font-bold text-[var(--color-fc-gray-mid)] uppercase tracking-wider block">
                  Reste à Percevoir
                </span>
                <div className="text-2xl sm:text-3xl font-black text-rose-600">
                  {remaining.toLocaleString("fr-FR")} <span className="text-xs font-bold text-[var(--color-fc-gray-mid)]">FCFA</span>
                </div>
                <span className="text-xs text-[var(--color-fc-gray-mid)] block">
                  {remaining === 0 ? "Formation 100% soldée !" : "Selon échéancier prévu"}
                </span>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-[var(--color-fc-gray-light)]  space-y-2">
                <span className="text-xs font-bold text-[var(--color-fc-gray-mid)] uppercase tracking-wider block">
                  Prochaine Échéance
                </span>
                <div className="text-lg sm:text-xl font-bold text-[var(--color-fc-black)]">
                  {nextPendingSchedule ? nextPendingSchedule.dueDate : "Aucune échéance en attente"}
                </div>
                <span className="text-xs text-[var(--color-fc-primary)] font-semibold block">
                  {nextPendingSchedule
                    ? `${nextPendingSchedule.amount.toLocaleString("fr-FR")} FCFA à régler`
                    : "Situation à jour"}
                </span>
              </div>
            </div>

            {/* Scholarship (Bourse) block */}
            {["inscrit", "actif"].includes(data.student.status) &&
              data.student.scholarshipStatus !== "valide" &&
              data.student.scholarshipStatus !== "declared" && (
                <div className="rounded-2xl border border-[var(--color-fc-primary)]/20 bg-[var(--color-fc-surface)] p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h3 className="text-base font-bold text-[var(--color-fc-black)]">{BOURSE_POUR_ELLES_LABEL}</h3>
                      <p className="mt-1 text-xs leading-6 text-[var(--color-fc-gray-mid)] max-w-xl">
                        {data.student.scholarshipStatus === "refuse"
                          ? data.student.scholarshipAdminNote
                            ? `Votre précédente déclaration n'a pas été retenue. Motif : ${data.student.scholarshipAdminNote}`
                            : "Votre précédente déclaration de bourse n'a pas été retenue. Vous pouvez la soumettre à nouveau."
                          : `Bourse destinée aux femmes qui se lancent dans les métiers du numérique. Les boursières paient ${BOURSE_POUR_ELLES_PAYABLE.toLocaleString("fr-FR")} FCFA au total. Éligible uniquement pour : ${boursePourEllesEligibleLabels()}.`}
                      </p>
                      {!bourseEligible && (
                        <p className="mt-2 text-xs font-bold text-rose-600">
                          Votre formation ({data.formation?.title || "—"}) n&apos;est pas éligible à cette bourse.
                        </p>
                      )}
                    </div>
                    {bourseEligible && (
                      <button
                        onClick={() => { setScholarshipOpen((v) => !v); setScholarshipMsg(null); }}
                        className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[var(--color-fc-deep)] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--color-fc-primary)]"
                      >
                        {data.student.scholarshipStatus === "refuse" ? `Redéclarer ${BOURSE_POUR_ELLES_LABEL}` : `Déclarer ${BOURSE_POUR_ELLES_LABEL}`}
                      </button>
                    )}
                  </div>

                  {scholarshipMsg && (
                    <p className="mt-3 text-xs font-semibold text-[var(--color-fc-primary)]">{scholarshipMsg}</p>
                  )}

                  {scholarshipOpen && (
                    <div className="mt-5 space-y-4 rounded-xl border border-[var(--color-fc-gray-light)] bg-white p-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                          <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Type de bourse *</span>
                          <input
                            type="text"
                            readOnly
                            value={scholarshipType}
                            className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm font-semibold text-[var(--color-fc-primary)] outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Organisme / Sponsor</span>
                          <input
                            type="text"
                            placeholder="ex: Fondation X, Entreprise Y..."
                            value={scholarshipProvider}
                            onChange={(e) => setScholarshipProvider(e.target.value)}
                            className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none transition-colors focus:border-[var(--color-fc-primary)]"
                          />
                        </label>
                      </div>
                      <label className="block">
                        <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">
                          Justificatif (optionnel) — attestation de bourse en PDF ou image
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,application/pdf"
                          onChange={(e) => setScholarshipFile(e.target.files?.[0] || null)}
                          className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-2.5 text-xs text-[var(--color-fc-gray-mid)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-fc-surface)] file:px-3 file:py-2 file:text-xs file:font-bold file:text-[var(--color-fc-primary)]"
                        />
                      </label>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => void handleDeclareScholarship()}
                          disabled={isDeclaringScholarship}
                          className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-fc-deep)] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--color-fc-primary)] disabled:opacity-60"
                        >
                          {isDeclaringScholarship ? "Envoi en cours..." : "Envoyer ma déclaration"}
                        </button>
                        <button
                          onClick={() => setScholarshipOpen(false)}
                          className="text-xs font-bold text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

            {data.student.scholarshipStatus === "declared" && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
                <h3 className="text-sm font-bold text-amber-800">Bourse en attente de confirmation</h3>
                <p className="mt-1 text-xs leading-6 text-amber-700">
                  Votre déclaration{data.student.scholarshipType ? ` (${data.student.scholarshipType})` : ""} a été transmise à
                  l&apos;administration. Votre solde sera recalculé automatiquement après confirmation.
                </p>
              </div>
            )}

            {data.student.scholarshipStatus === "valide" && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-emerald-800">
                      {data.student.scholarshipType || BOURSE_POUR_ELLES_LABEL} validée
                    </h3>
                    <p className="mt-1 text-xs leading-6 text-emerald-700">
                      Vous ne payez que{" "}
                      <strong>
                        {(data.student.scholarshipPayableAmount ?? BOURSE_POUR_ELLES_PAYABLE).toLocaleString("fr-FR")} FCFA
                      </strong>{" "}
                      au total, quelle que soit la formation. Montant couvert par la bourse :{" "}
                      <strong>
                        {Math.max(
                          0,
                          (data.student.totalAmount || 0) -
                            (data.student.scholarshipPayableAmount ?? BOURSE_POUR_ELLES_PAYABLE)
                        ).toLocaleString("fr-FR")} FCFA
                      </strong>{" "}
                      • Nouveau solde à payer :{" "}
                      <strong>{(data.student.remainingAmount || 0).toLocaleString("fr-FR")} FCFA</strong>
                      {data.student.scholarshipAdminNote ? ` • Note : ${data.student.scholarshipAdminNote}` : ""}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Notifications & Quick Actions Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Schedules Preview */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[var(--color-fc-black)]">Situation de l&apos;Échéancier</h3>
                  <button
                    onClick={() => setActiveTab("paiements")}
                    className="text-xs font-bold text-[var(--color-fc-primary)] hover:underline"
                  >
                    Voir tout →
                  </button>
                </div>

                <div className="space-y-3">
                  {data.schedules.slice(0, 4).map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-[var(--color-fc-black)] block">{s.title}</span>
                        <span className="text-[var(--color-fc-gray-mid)] text-[11px]">Échéance : {s.dueDate}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-[var(--color-fc-black)] block">
                          {s.amount.toLocaleString("fr-FR")} FCFA
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                            s.status === "paye"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-[var(--color-fc-surface)] text-[var(--color-fc-black)]"
                          }`}
                        >
                          {s.status === "paye" ? "Payé ✓" : "En attente"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notifications Card */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[var(--color-fc-primary)]" />
                    Dernières Notifications
                  </h3>
                  <button
                    onClick={() => setActiveTab("notifications")}
                    className="text-xs font-bold text-[var(--color-fc-primary)] hover:underline"
                  >
                    Voir ({unreadNotifsCount})
                  </button>
                </div>

                <div className="space-y-3">
                  {data.notifications.slice(0, 3).map((notif) => (
                    <div
                      key={notif.id}
                      className={`p-3 rounded-xl border text-xs space-y-1 ${
                        notif.isRead
                          ? "bg-white border-[var(--color-fc-gray-light)] text-[var(--color-fc-gray-mid)]"
                          : "bg-[var(--color-fc-surface)]/60 border-[var(--color-fc-primary)]/20 text-[var(--color-fc-black)] font-medium"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[var(--color-fc-black)]">{notif.title}</span>
                        <span className="text-[10px] text-[var(--color-fc-gray-mid)]">
                          {new Date(notif.createdAt).toLocaleDateString("fr-FR")}
                        </span>
                      </div>
                      <p className="text-[var(--color-fc-gray-mid)] text-[11px] leading-relaxed">{notif.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MES PAIEMENTS & ÉCHÉANCIER */}
        {activeTab === "paiements" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Échéancier Personnalisé de Formation</h2>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">
                  Visualisez le calendrier complet de vos versements et effectuez vos règlements en ligne.
                </p>
              </div>

              {remaining > 0 && (
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <button
                    onClick={() => {
                      setSelectedScheduleId(nextPendingSchedule?.id || null);
                      setPaymentAmount(nextPendingSchedule?.amount || 50000);
                      setShowPaymentModal(true);
                    }}
                    className="px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)]  shadow-blue-600/20 transition-all flex items-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Payer une mensualité</span>
                  </button>
                  <button
                    onClick={() => void handleFedapayPayment(nextPendingSchedule?.amount || 50000, nextPendingSchedule?.id)}
                    disabled={fedapayLoading}
                    className="px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20 transition-all flex items-center gap-2 disabled:opacity-60"
                  >
                    {fedapayLoading ? "Redirection..." : (<><CreditCard className="w-4 h-4" /><span>Payer en ligne (Fedapay)</span></>)}
                  </button>
                </div>
              )}
            </div>

            {/* Pending online payment requests */}
            {data.paymentRequests && data.paymentRequests.some((r) => r.status === "en_attente") && (
              <div className="p-4 rounded-2xl bg-[var(--color-fc-surface)] border border-[var(--color-fc-primary)]/20 space-y-2">
                <h3 className="text-xs font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Paiements en ligne en attente de validation
                </h3>
                <div className="space-y-1.5">
                  {data.paymentRequests
                    .filter((r) => r.status === "en_attente")
                    .map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-lg border border-[var(--color-fc-primary)]/20 px-3 py-2 text-[11px]"
                      >
                        <span className="font-mono font-bold text-[var(--color-fc-primary)]">{r.reference}</span>
                        <span className="text-[var(--color-fc-black)] font-semibold">
                          {r.amount.toLocaleString("fr-FR")} FCFA via {r.method}
                        </span>
                        <span className="text-[var(--color-fc-gray-mid)]">
                          {new Date(r.createdAt).toLocaleString("fr-FR")}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[var(--color-fc-surface)] text-[var(--color-fc-primary)] font-bold">
                          En attente
                        </span>
                      </div>
                    ))}
                </div>
                <p className="text-[10px] text-[var(--color-fc-primary)]/70">
                  Votre reçu officiel sera généré dès validation par notre équipe financière.
                </p>
              </div>
            )}

            {/* Schedules Table */}
            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] overflow-hidden ">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--color-fc-bg)] border-b border-[var(--color-fc-gray-light)] text-[var(--color-fc-gray-mid)] font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Échéance / Motif</th>
                      <th className="py-3 px-4">Montant</th>
                      <th className="py-3 px-4">Date Limite</th>
                      <th className="py-3 px-4">Statut</th>
                      <th className="py-3 px-4">Référence</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                    {data.schedules.map((schedule) => (
                      <tr key={schedule.id} className="hover:bg-[var(--color-fc-bg)]/70 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-[var(--color-fc-black)]">{schedule.title}</td>
                        <td className="py-3.5 px-4 font-extrabold text-[var(--color-fc-black)]">
                          {schedule.amount.toLocaleString("fr-FR")} FCFA
                        </td>
                        <td className="py-3.5 px-4 text-[var(--color-fc-gray-mid)]">{schedule.dueDate}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              schedule.status === "paye"
                                ? "bg-emerald-100 text-emerald-800"
                                : schedule.status === "en_retard"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-[var(--color-fc-surface)] text-[var(--color-fc-black)]"
                            }`}
                          >
                            {schedule.status === "paye"
                              ? "Payé ✓"
                              : schedule.status === "en_retard"
                              ? "En retard ⚠️"
                              : "En attente"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[var(--color-fc-gray-mid)] font-mono text-[11px]">
                          {schedule.transactionRef || "—"}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {schedule.status === "paye" ? (
                            <button
                              onClick={() => {
                                const matchedReceipt = data.receipts[0];
                                if (matchedReceipt) {
                                  setViewingReceipt({
                                    receiptNumber: matchedReceipt.receiptNumber,
                                    amount: schedule.amount,
                                    date: schedule.paidAt || "2025-01-10",
                                    method: "Mobile Money",
                                    ref: schedule.transactionRef || "TRX-AUTO",
                                    verificationCode: matchedReceipt.verificationCode,
                                  });
                                }
                              }}
                              className="text-xs font-bold text-[var(--color-fc-primary)] hover:underline"
                            >
                              Reçu
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setSelectedScheduleId(schedule.id);
                                setPaymentAmount(schedule.amount);
                                setShowPaymentModal(true);
                              }}
                              className="px-3 py-1 rounded-lg text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)] "
                            >
                              Régler
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Payments History */}
            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-4">
              <h3 className="text-base font-bold text-[var(--color-fc-black)]">Historique des Versements Validés</h3>

              <div className="space-y-3">
                {data.payments.length === 0 ? (
                  <p className="text-xs text-[var(--color-fc-gray-mid)] italic">Aucun versement enregistré pour le moment.</p>
                ) : (
                  data.payments.map((p) => (
                    <div
                      key={p.id}
                      className="p-4 rounded-xl bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[var(--color-fc-black)] font-mono text-sm">
                            {p.receiptNumber}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Validé ✓
                          </span>
                        </div>
                        <p className="text-[var(--color-fc-gray-mid)] text-[11px]">
                          Mode : <strong>{p.paymentMethod}</strong> • Date : {p.paidAt} • Réf : {p.transactionRef}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="text-base font-black text-[var(--color-fc-black)]">
                          {p.amount.toLocaleString("fr-FR")} FCFA
                        </span>
                        <button
                          onClick={() => {
                            const rec = data.receipts.find((r) => r.paymentId === p.id) || data.receipts[0];
                            setViewingReceipt({
                              receiptNumber: p.receiptNumber,
                              amount: p.amount,
                              date: p.paidAt,
                              method: p.paymentMethod,
                              ref: p.transactionRef,
                              verificationCode: rec?.verificationCode || "—",
                            });
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold text-[var(--color-fc-primary)] bg-white border border-[var(--color-fc-primary)]/20 hover:bg-[var(--color-fc-surface)] transition-colors flex items-center gap-1"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Reçu</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MES REÇUS OFFICIELS */}
        {activeTab === "recus" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Reçus de Paiement Numériques Officiels</h2>
              <p className="text-xs text-[var(--color-fc-gray-mid)]">
                Chaque reçu dispose d&apos;un code de vérification unique et d&apos;un QR code scannable conforme aux normes administratives.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {data.receipts.map((rec) => {
                const payment = data.payments.find((p) => p.id === rec.paymentId) || data.payments[0];
                return (
                  <div
                    key={rec.id}
                    className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-4 relative overflow-hidden"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-fc-gray-mid)]">
                          Reçu Officiel FuturCraft
                        </span>
                        <h4 className="text-lg font-mono font-black text-[var(--color-fc-black)]">
                          {rec.receiptNumber}
                        </h4>
                        <span className="text-xs text-[var(--color-fc-gray-mid)] block">Émis le : {rec.issuedAt}</span>
                      </div>

                      <div className="w-12 h-12 rounded-xl bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] flex items-center justify-center text-[var(--color-fc-black)]">
                        <QrCode className="w-7 h-7 text-[var(--color-fc-black)]" />
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] text-xs space-y-1 font-mono">
                      <div className="flex justify-between">
                        <span className="text-[var(--color-fc-gray-mid)]">Montant :</span>
                        <strong className="text-[var(--color-fc-black)]">
                          {payment ? payment.amount.toLocaleString("fr-FR") : "—"} FCFA
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--color-fc-gray-mid)]">Moyen :</span>
                        <span>{payment?.paymentMethod || "Mobile Money"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--color-fc-gray-mid)]">Code sécurité :</span>
                        <span className="text-[var(--color-fc-primary)] font-bold">{rec.verificationCode}</span>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center gap-3">
                      <button
                        onClick={() =>
                          setViewingReceipt({
                            receiptNumber: rec.receiptNumber,
                            amount: payment ? payment.amount : 50000,
                            date: rec.issuedAt,
                            method: payment?.paymentMethod || "Mobile Money",
                            ref: payment?.transactionRef || "TRX-AUTO",
                            verificationCode: rec.verificationCode,
                          })
                        }
                        className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)]  flex items-center justify-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Imprimer / PDF</span>
                      </button>

                      <Link
                        href={`/recu/${rec.receiptNumber}?code=${encodeURIComponent(rec.verificationCode)}`}
                        target="_blank"
                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-[var(--color-fc-black)] bg-[var(--color-fc-bg)] hover:bg-[var(--color-fc-gray-light)] flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Page publique</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: ATTESTATIONS & DOCUMENTS */}
        {activeTab === "documents" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Documents Administratifs &amp; Scolarité</h2>
              <p className="text-xs text-[var(--color-fc-gray-mid)]">
                Téléchargez vos attestations officielles générées au format PDF certifié pour vos démarches.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Document 1: Attestation d'inscription */}
              <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--color-fc-surface)] text-[var(--color-fc-primary)] flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--color-fc-black)]">Attestation d&apos;Inscription 2024-2025</h3>
                  <p className="text-xs text-[var(--color-fc-gray-mid)] mt-1">
                    Document officiel certifiant votre inscription en formation professionnelle à FuturCraft Institut.
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    onClick={() => window.print()}
                    className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)] flex items-center justify-center gap-2 "
                  >
                    <Download className="w-4 h-4" />
                    <span>Télécharger l&apos;Attestation Certifiée</span>
                  </button>
                </div>
              </div>

              {/* Document 2: Certificat de scolarité */}
              <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-fc-primary)]/8 text-[var(--color-fc-primary)]">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--color-fc-black)]">Règlement Intérieur &amp; Charte Pédagogique</h3>
                  <p className="text-xs text-[var(--color-fc-gray-mid)] mt-1">
                    Guide de l&apos;étudiant, critères d&apos;évaluation, modalités de soutenance et charte du matériel informatique.
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    onClick={() => alert("Le règlement intérieur est disponible auprès de la scolarité de FuturCraft.")}
                    className="w-full py-2.5 rounded-xl text-xs font-bold text-[var(--color-fc-black)] bg-[var(--color-fc-bg)] hover:bg-[var(--color-fc-gray-light)] flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Consulter le guide PDF</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: MA FORMATION */}
        {activeTab === "formation" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-4">
              <h2 className="text-xl font-bold text-[var(--color-fc-black)]">{data.formation?.title}</h2>
              <div className="flex flex-wrap gap-4 text-xs text-[var(--color-fc-gray-mid)]">
                <span>⏱️ Durée : <strong>{data.formation?.duration}</strong></span>
                <span>📍 Campus : <strong>{data.formation?.campus}</strong></span>
                <span>🎓 Mode : <strong>{data.formation?.mode}</strong></span>
                {data.student.formationStartDate && (
                  <span>📅 Début : <strong>{new Date(data.student.formationStartDate).toLocaleDateString("fr-FR")}</strong></span>
                )}
                <span>
                  👤 Profil :{" "}
                  <strong>
                    {data.student.candidateStatus === "ancien"
                      ? `Ancien étudiant (${data.student.previousYear || "année non précisée"})`
                      : "Nouveau candidat"}
                  </strong>
                </span>
              </div>
            </div>

            {/* Certificat */}
            {["actif", "termine"].includes(data.student.status) && (
              <div className="rounded-2xl border border-[var(--color-fc-primary)]/20 bg-[var(--color-fc-surface)] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-[var(--color-fc-black)]">Certificat Professionnel de Compétences</h3>
                  <p className="mt-1 text-xs leading-6 text-[var(--color-fc-gray-mid)]">
                    Téléchargez votre certificat officiel au format PDF (vérifiable en ligne par QR code).
                  </p>
                </div>
                <a
                  href={`/api/certificat/${data.student.studentNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[var(--color-fc-deep)] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--color-fc-primary)]"
                >
                  <Download className="w-4 h-4" /> Télécharger
                </a>
              </div>
            )}

            {/* Modules details */}
            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-4">
              <div>
                <h3 className="text-base font-bold text-[var(--color-fc-black)]">Progression du Curriculum</h3>
                <p className="mt-1 text-xs leading-5 text-[var(--color-fc-gray-mid)]">
                  Cochez uniquement les modules que vous avez réellement étudiés et acquis :
                  ce sont eux — et eux seuls — qui apparaîtront comme compétences sur votre
                  profil public (page Entreprises).{" "}
                  {(() => {
                    try {
                      const progress = JSON.parse(data.student.moduleProgress || "{}");
                      const modules = data.formation?.modules ? (JSON.parse(data.formation.modules) as any[]) : [];
                      const done = modules.filter((m) => progress[m.moduleNumber] === "done").length;
                      return modules.length > 0 ? `${done}/${modules.length} module(s) validé(s).` : "";
                    } catch {
                      return "";
                    }
                  })()}
                </p>
              </div>
              <div className="space-y-3">
                {data.formation?.modules ? (
                  (JSON.parse(data.formation.modules) as any[]).map((m, idx) => {
                    const progress = (() => {
                      try { return JSON.parse(data.student.moduleProgress || "{}"); } catch { return {}; }
                    })();
                    const done = progress[m.moduleNumber] === "done";
                    return (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border space-y-1 text-xs transition-colors ${done ? "bg-emerald-50 border-emerald-200" : "bg-[var(--color-fc-bg)] border-[var(--color-fc-gray-light)]"}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={async (e) => {
                              const checked = e.target.checked;
                              let current: Record<string, string> = {};
                              try { current = JSON.parse(data.student.moduleProgress || "{}"); } catch {}
                              current[m.moduleNumber] = checked ? "done" : "todo";
                              const newProgress = JSON.stringify(current);
                              try {
                                await fetch("/api/student-me", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ moduleProgress: newProgress }),
                                });
                                setData((prev: any) => ({
                                  ...prev,
                                  student: { ...prev.student, moduleProgress: newProgress },
                                }));
                              } catch (err) {
                                console.error(err);
                              }
                            }}
                            className="h-4 w-4 rounded border-[var(--color-fc-gray-light)] text-[var(--color-fc-primary)] focus:ring-[var(--color-fc-primary)]/30"
                          />
                          <span className="font-extrabold text-[var(--color-fc-primary)]">{m.moduleNumber}</span>
                        </div>
                        <span className="text-[var(--color-fc-gray-mid)] font-medium">{m.duration}</span>
                      </div>
                      <h4 className={`font-bold text-sm ${done ? "text-emerald-800 line-through" : "text-[var(--color-fc-black)]"}`}>{m.title}</h4>
                      <p className="text-[var(--color-fc-gray-mid)] text-[11px] leading-relaxed">{m.description}</p>
                    </div>
                  );
                  })
                ) : (
                  <p className="text-xs text-[var(--color-fc-gray-mid)]">Modules disponibles au secrétariat.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB: MES PROJETS (soumission pour validation admin) */}
        {activeTab === "projets" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Mes projets & portfolio</h2>
                <p className="mt-1 text-xs leading-6 text-[var(--color-fc-gray-mid)]">
                  Déposez vos projets avec images, captures d&apos;écran et liens. L&apos;administration les examine avant publication dans la galerie publique, consultable par les entreprises.
                </p>
              </div>
              <button
                onClick={() => { setEditingProject(null); setProjectEditorOpen(true); }}
                className="inline-flex items-center gap-2 self-start rounded-xl bg-[var(--color-fc-deep)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)]"
              >
                <Plus className="h-4 w-4" /> Soumettre un projet
              </button>
            </div>

            {!projectsLoaded ? (
              <p className="text-xs text-[var(--color-fc-gray-mid)]">Chargement de vos projets…</p>
            ) : myProjects.length === 0 ? (
              <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-10 text-center">
                <FolderGit2 className="mx-auto h-9 w-9 text-[var(--color-fc-primary)]" />
                <h3 className="mt-3 text-base font-bold text-[var(--color-fc-black)]">Aucun projet déposé</h3>
                <p className="mt-1 text-xs text-[var(--color-fc-gray-mid)]">
                  Commencez par ajouter votre premier projet pour construire votre portfolio visible par les recruteurs.
                </p>
                <button
                  onClick={() => { setEditingProject(null); setProjectEditorOpen(true); }}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--color-fc-deep)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)]"
                >
                  <Plus className="h-4 w-4" /> Ajouter mon premier projet
                </button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {myProjects.map((p) => {
                  const statusLabel =
                    p.status === "publie" ? "Publié sur le site" :
                    p.status === "rejete" ? "Non retenu" : "En attente de validation";
                  const statusStyle =
                    p.status === "publie" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                    p.status === "rejete" ? "bg-rose-50 text-rose-700 border-rose-200" :
                    "bg-amber-50 text-amber-800 border-amber-200";
                  return (
                    <div key={p.id} className="overflow-hidden rounded-2xl border border-[var(--color-fc-gray-light)] bg-white">
                      <div className="relative aspect-[16/9] bg-[var(--color-fc-bg)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.coverImage} alt={p.title} className="h-full w-full object-cover" />
                        <span className={`absolute left-3 top-3 rounded-lg border px-2.5 py-1 text-[10px] font-bold ${statusStyle}`}>
                          {statusLabel}
                        </span>
                      </div>
                      <div className="space-y-3 p-4">
                        <div>
                          <h3 className="text-base font-bold text-[var(--color-fc-black)]">{p.title}</h3>
                          <p className="text-xs font-semibold text-[var(--color-fc-primary)]">{p.tagline}</p>
                        </div>
                        <p className="line-clamp-2 text-xs leading-5 text-[var(--color-fc-gray-mid)]">{p.description}</p>
                        {p.adminNote && (
                          <p className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11px] leading-5 text-rose-700">
                            <strong>Note de l&apos;administration :</strong> {p.adminNote}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {p.status !== "publie" && (
                            <button
                              onClick={() => { setEditingProject(p); setProjectEditorOpen(true); }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-fc-surface)] px-3 py-1.5 text-[11px] font-bold text-[var(--color-fc-primary)] hover:bg-blue-100"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Modifier
                            </button>
                          )}
                          <button
                            onClick={async () => {
                              if (!window.confirm(`Supprimer définitivement le projet « ${p.title} » ?`)) return;
                              const res = await fetch(`/api/student-projects/${p.id}`, { method: "DELETE" });
                              if (res.ok) setMyProjects((cur) => cur.filter((x) => x.id !== p.id));
                              else window.alert("Impossible de supprimer ce projet.");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Supprimer
                          </button>
                          {p.status === "publie" && (
                            <Link href="/projets-etudiants" target="_blank" className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-[var(--color-fc-primary)] hover:underline">
                              Voir sur le site <ExternalLink className="h-3 w-3" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: NOTIFICATIONS */}
        {activeTab === "notifications" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Centre de Notifications</h2>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">Alertes sur vos paiements, événements et documents.</p>
              </div>

              {unreadNotifsCount > 0 && (
                <button
                  onClick={async () => {
                    await fetch("/api/notifications", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ markAllStudentId: data.student.id }),
                    });
                    setData((prev) => ({
                      ...prev,
                      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
                    }));
                  }}
                  className="text-xs font-bold text-[var(--color-fc-primary)] hover:underline"
                >
                  Tout marquer comme lu
                </button>
              )}
            </div>

            <div className="space-y-3">
              {data.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 text-xs ${
                    n.isRead
                      ? "bg-white border-[var(--color-fc-gray-light)]"
                      : "bg-[var(--color-fc-surface)]/70 border-[var(--color-fc-primary)]/20 font-medium"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--color-fc-black)] text-sm">{n.title}</span>
                      {!n.isRead && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[var(--color-fc-deep)] text-white">
                          Nouveau
</span>
                      )}
                    </div>
                    <p className="text-[var(--color-fc-gray-mid)] text-xs leading-relaxed">{n.message}</p>
                    <span className="text-[10px] text-[var(--color-fc-gray-mid)] block pt-1">
                      {new Date(n.createdAt).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </div>

                  {!n.isRead && (
                    <button
                      onClick={() => handleMarkNotifRead(n.id)}
                      className="text-[11px] font-bold text-[var(--color-fc-primary)] hover:underline shrink-0"
                    >
                      Marquer lu
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: MON PROFIL */}
        {activeTab === "profil" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Note de l'administration */}
            {data.student.validationNote && (
              <div className="rounded-2xl border border-[var(--color-fc-primary)]/20 bg-[var(--color-fc-surface)] p-6 max-w-2xl">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[var(--color-fc-primary)]" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-fc-primary)]">
                    Note de l&apos;administration
                  </span>
                </div>
                <p className="mt-2 text-sm leading-7 text-[var(--color-fc-black)] whitespace-pre-line">
                  {data.student.validationNote}
                </p>
              </div>
            )}

            {/* Checklist profil public */}
            {(() => {
              const comp = getProfileCompleteness(data.student);
              return (
                <div className="max-w-2xl rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-6 space-y-3">
                  <div>
                    <h2 className="text-base font-bold text-[var(--color-fc-black)]">
                      Profil public pour les recruteurs — {comp.doneCount}/{comp.total} ({comp.percent}%)
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-[var(--color-fc-gray-mid)]">
                      Cochez chaque élément ci-dessous pour maximiser vos chances sur la page Entreprises.
                      {comp.isComplete ? " Votre profil est complet, félicitations !" : ""}
                    </p>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)]">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${comp.percent}%` }} />
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    {comp.checks.map((c) => (
                      <li key={c.key} className="flex items-center gap-2">
                        {c.done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Clock className="h-4 w-4 shrink-0 text-amber-500" />
                        )}
                        <span className={c.done ? "font-semibold text-emerald-800" : "font-semibold text-[var(--color-fc-gray-mid)]"}>{c.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}

            {/* Identité visuelle & CV */}
            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-5 max-w-2xl">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Photo de profil &amp; Curriculum Vitae</h2>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">
                  Ces éléments sont mis en avant sur notre page Entreprises pour les recruteurs, une fois votre compte validé.
                </p>
              </div>

              {profileSaveSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Profil mis à jour avec succès !</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Avatar */}
                <div className="rounded-2xl border border-[var(--color-fc-gray-light)] p-4 space-y-3">
                  <span className="text-xs font-bold text-[var(--color-fc-black)] block">Photo de profil</span>
                  <div className="flex items-center gap-3">
                    {data.student.avatarUrl ? (
                      <Image
                        src={data.student.avatarUrl}
                        alt="Photo de profil"
                        width={64}
                        height={64}
                        unoptimized
                        className="w-16 h-16 rounded-full object-cover border-2 border-blue-100"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-[var(--color-fc-bg)] border-2 border-[var(--color-fc-gray-light)] flex items-center justify-center">
                        <Camera className="w-6 h-6 text-[var(--color-fc-gray-mid)]" />
                      </div>
                    )}
                    <div className="space-y-1.5 flex-1">
                      <label className="block">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold text-[var(--color-fc-primary)] bg-[var(--color-fc-surface)] hover:bg-blue-100 cursor-pointer transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          {isUploadingAvatar ? "Envoi..." : "Choisir une photo"}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/heic,image/heif"
                          className="hidden"
                          disabled={isUploadingAvatar}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleUploadFile("avatar", f);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      {data.student.avatarUrl && (
                        <button
                          onClick={() => void handleRemoveFile("avatar")}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Supprimer
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* CV */}
                <div className="rounded-2xl border border-[var(--color-fc-gray-light)] p-4 space-y-3">
                  <span className="text-xs font-bold text-[var(--color-fc-black)] block">Curriculum Vitae (PDF)</span>
                  <div className="space-y-2">
                    {data.student.cvUrl ? (
                      <a
                        href={data.student.cvUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 text-[11px] font-bold text-[var(--color-fc-primary)] hover:underline"
                      >
                        <FileText className="w-4 h-4" />
                        Voir mon CV actuel
                      </a>
                    ) : (
                      <p className="text-[11px] text-[var(--color-fc-gray-mid)] flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Aucun CV déposé pour le moment.
                      </p>
                    )}
                    <label className="block">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold text-[var(--color-fc-primary)] bg-[var(--color-fc-surface)] hover:bg-blue-100 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        {isUploadingCv ? "Envoi..." : data.student.cvUrl ? "Remplacer le CV" : "Déposer mon CV"}
                      </span>
                      <input
                        type="file"
                        accept="application/pdf"
                        className="hidden"
                        disabled={isUploadingCv}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadFile("cv", f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {data.student.cvUrl && (
                      <button
                        onClick={() => void handleRemoveFile("cv")}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Supprimer le CV
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* À l'œuvre : photos de pratique + vidéo */}
            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6 space-y-5 max-w-2xl">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-fc-black)]">À l&apos;œuvre — photos &amp; vidéo de pratique</h2>
                <p className="text-xs leading-5 text-[var(--color-fc-gray-mid)]">
                  En complément de votre photo de profil, ajoutez 2 à 3 photos vous montrant en
                  pleine pratique et une courte vidéo de démonstration. Elles s&apos;afficheront
                  sur votre fiche publique (page Entreprises) une fois votre profil activé par
                  l&apos;administration.
                </p>
              </div>

              <div className="space-y-3">
                <span className="block text-xs font-bold text-[var(--color-fc-black)]">
                  Photos de pratique ({galleryImages.length}/3)
                </span>
                {galleryImages.length > 0 ? (
                  <div className="grid grid-cols-3 gap-3">
                    {galleryImages.map((url, i) => (
                      <div key={`${url}-${i}`} className="relative overflow-hidden rounded-xl border border-[var(--color-fc-gray-light)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt={`En pratique (${i + 1})`} className="aspect-[4/3] w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => void handleRemoveGalleryPhoto(url)}
                          aria-label="Supprimer cette photo"
                          className="absolute right-1.5 top-1.5 rounded-lg bg-white/90 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] italic text-[var(--color-fc-gray-mid)]">Aucune photo de pratique pour le moment.</p>
                )}
                <label className="block">
                  <span className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${galleryImages.length >= 3 ? "bg-[var(--color-fc-bg)] text-[var(--color-fc-gray-mid)] cursor-not-allowed" : "text-[var(--color-fc-primary)] bg-[var(--color-fc-surface)] hover:bg-blue-100 cursor-pointer"}`}>
                    <Upload className="h-3.5 w-3.5" />
                    {isUploadingGallery ? "Envoi..." : galleryImages.length >= 3 ? "Maximum 3 photos atteint" : "Ajouter une photo de pratique"}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/heic,image/heif"
                    className="hidden"
                    disabled={isUploadingGallery || galleryImages.length >= 3}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadGallery(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              <div className="space-y-3 border-t border-[var(--color-fc-gray-light)] pt-4">
                <span className="block text-xs font-bold text-[var(--color-fc-black)]">Vidéo « à l&apos;œuvre » (1 vidéo)</span>
                {data.student.practiceVideoUrl ? (
                  <div className="space-y-2">
                    <video src={data.student.practiceVideoUrl} controls playsInline preload="metadata" className="max-h-64 w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-black" />
                    <button
                      type="button"
                      onClick={() => void handleRemoveVideo()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Supprimer la vidéo
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] italic text-[var(--color-fc-gray-mid)]">Aucune vidéo de pratique pour le moment.</p>
                )}
                <label className="block">
                  <span className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--color-fc-surface)] px-3 py-1.5 text-[11px] font-bold text-[var(--color-fc-primary)] hover:bg-blue-100">
                    <Upload className="h-3.5 w-3.5" />
                    {isUploadingVideo ? "Envoi de la vidéo..." : data.student.practiceVideoUrl ? "Remplacer la vidéo (MP4/WebM/MOV, 50 Mo max)" : "Ajouter ma vidéo de pratique (MP4/WebM/MOV, 50 Mo max)"}
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    disabled={isUploadingVideo}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadVideo(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-6 max-w-2xl">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Coordonnées Étudiant</h2>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">
                  Mettez à jour vos coordonnées directes pour recevoir les alertes SMS et WhatsApp.
                </p>
              </div>

              {profileSaveSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Profil mis à jour avec succès !</span>
                </div>
              )}

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <span className="block font-bold text-[var(--color-fc-black)] mb-1">Nom complet</span>
                    <div className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] font-semibold text-[var(--color-fc-black)]">
                      {data.student.firstName} {data.student.lastName}
                    </div>
                  </div>
                  <div>
                    <span className="block font-bold text-[var(--color-fc-black)] mb-1">Matricule Étudiant</span>
                    <div className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] font-mono font-bold text-blue-700">
                      {data.student.studentNumber}
                    </div>
                  </div>
                  <div>
                    <span className="block font-bold text-[var(--color-fc-black)] mb-1">Téléphone</span>
                    <div className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)]">
                      {data.student.phone}
                    </div>
                  </div>
                  <div>
                    <span className="block font-bold text-[var(--color-fc-black)] mb-1">WhatsApp</span>
                    <div className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)]">
                      {data.student.whatsapp || "Non renseigné"}
                    </div>
                  </div>
                  <div>
                    <span className="block font-bold text-[var(--color-fc-black)] mb-1">Email</span>
                    <div className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] break-all">
                      {data.student.email}
                    </div>
                  </div>
                  <div>
                    <span className="block font-bold text-[var(--color-fc-black)] mb-1">Ville & adresse</span>
                    <div className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)]">
                      {data.student.city || "—"}{data.student.address ? ` · ${data.student.address}` : ""}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--color-fc-primary)]/20 bg-[var(--color-fc-surface)] p-3 text-[11px] leading-5 text-[var(--color-fc-black)]">
                  Toute modification de vos informations (nom, téléphone, email, ville, adresse) ou
                  liée à votre <strong>paiement</strong> est soumise à la <strong>validation de
                  l&apos;administration</strong> avant d&apos;être appliquée à votre dossier.
                </div>

                {pendingChangeRequest && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-5 text-amber-800">
                    <strong>Demande en cours de validation.</strong> Vos modifications seront appliquées
                    automatiquement dès son acceptation par l&apos;administration.
                  </div>
                )}

                <div className="pt-1">
                  <button
                    onClick={openChangeRequestForm}
                    disabled={Boolean(pendingChangeRequest)}
                    className="px-6 py-2.5 rounded-xl font-bold text-xs text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {pendingChangeRequest ? "Demande déjà en attente" : "Demander une modification"}
                  </button>
                </div>
              </div>
            </div>

            {/* Historique des demandes de modification */}
            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6 space-y-4 max-w-2xl">
              <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Mes demandes de modification</h2>
              {!changeRequestsLoaded ? (
                <p className="text-xs text-[var(--color-fc-gray-mid)]">Chargement…</p>
              ) : changeRequests.length === 0 ? (
                <p className="text-xs text-[var(--color-fc-gray-mid)]">Aucune demande pour le moment.</p>
              ) : (
                <div className="space-y-3">
                  {changeRequests.map((r) => {
                    let changes: Record<string, string> = {};
                    try { changes = JSON.parse(r.payload || "{}"); } catch { changes = {}; }
                    const chips = Object.entries(changes)
                      .map(([k, v]) => ({ k, v }))
                      .filter(({ v }) => v);
                    const statusChip =
                      r.status === "approuvee"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : r.status === "rejete"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-amber-50 text-amber-800 border-amber-200";
                    const statusLabel =
                      r.status === "approuvee" ? "Validée" : r.status === "rejete" ? "Refusée" : "En attente";
                    return (
                      <div key={r.id} className="rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono text-[var(--color-fc-gray-mid)]">
                            {new Date(r.createdAt).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </span>
                          <span className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold ${statusChip}`}>{statusLabel}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {chips.map(({ k, v }) => (
                            <span key={k} className="rounded-md bg-white border border-[var(--color-fc-gray-light)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-fc-black)]">
                              {k === "firstName" ? "Prénom" : k === "lastName" ? "Nom" : k === "phone" ? "Téléphone" : k === "whatsapp" ? "WhatsApp" : k === "email" ? "Email" : k === "city" ? "Ville" : k === "address" ? "Adresse" : k} : {v}
                            </span>
                          ))}
                        </div>
                        {r.paymentNote && (
                          <p className="text-[11px] text-[var(--color-fc-gray-mid)]">
                            <strong>Note paiement :</strong> {r.paymentNote}
                          </p>
                        )}
                        {r.adminNote && (
                          <p className="text-[11px] font-semibold text-rose-700">
                            Note de l&apos;administration : {r.adminNote}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MODAL: DEMANDE DE MODIFICATION (validation admin requise) */}
      {changeRequestOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--color-fc-deep)]/60 p-0 sm:p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full sm:max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--color-fc-gray-light)] bg-white p-5 sm:p-7 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[var(--color-fc-black)]">Demander une modification</h3>
                <p className="mt-1 text-[11px] leading-5 text-[var(--color-fc-gray-mid)]">
                  L&apos;administration validera chaque modification avant qu&apos;elle soit appliquée à votre dossier.
                </p>
              </div>
              <button
                onClick={() => setChangeRequestOpen(false)}
                aria-label="Fermer"
                className="rounded-xl border border-[var(--color-fc-gray-light)] p-2 text-[var(--color-fc-gray-mid)]"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block font-bold text-[var(--color-fc-black)]">Prénom</span>
                <input
                  type="text"
                  value={changeForm.firstName}
                  onChange={(e) => setChangeForm({ ...changeForm, firstName: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-bold text-[var(--color-fc-black)]">Nom</span>
                <input
                  type="text"
                  value={changeForm.lastName}
                  onChange={(e) => setChangeForm({ ...changeForm, lastName: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-bold text-[var(--color-fc-black)]">Téléphone</span>
                <input
                  type="text"
                  value={changeForm.phone}
                  onChange={(e) => setChangeForm({ ...changeForm, phone: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-bold text-[var(--color-fc-black)]">WhatsApp</span>
                <input
                  type="text"
                  value={changeForm.whatsapp}
                  onChange={(e) => setChangeForm({ ...changeForm, whatsapp: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)]"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block font-bold text-[var(--color-fc-black)]">Email</span>
                <input
                  type="email"
                  value={changeForm.email}
                  onChange={(e) => setChangeForm({ ...changeForm, email: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-bold text-[var(--color-fc-black)]">Ville</span>
                <input
                  type="text"
                  value={changeForm.city}
                  onChange={(e) => setChangeForm({ ...changeForm, city: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-bold text-[var(--color-fc-black)]">Adresse / Quartier</span>
                <input
                  type="text"
                  value={changeForm.address}
                  onChange={(e) => setChangeForm({ ...changeForm, address: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)]"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block font-bold text-[var(--color-fc-black)]">
                  Précision liée à votre paiement (facultatif)
                </span>
                <textarea
                  rows={3}
                  value={changeForm.paymentNote}
                  onChange={(e) => setChangeForm({ ...changeForm, paymentNote: e.target.value })}
                  placeholder="Ex. : j'ai réglé via un autre numéro MoMo, erreur sur mon échéancier, changement de moyen de paiement…"
                  className="w-full resize-y p-3 rounded-xl border border-[var(--color-fc-gray-light)]"
                />
              </label>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                onClick={() => setChangeRequestOpen(false)}
                className="rounded-xl border border-[var(--color-fc-gray-light)] px-4 py-2.5 text-xs font-bold text-[var(--color-fc-black)]"
              >
                Annuler
              </button>
              <button
                onClick={() => void handleSubmitChangeRequest()}
                disabled={isSubmittingChange}
                className="rounded-xl bg-[var(--color-fc-deep)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)] disabled:opacity-50"
              >
                {isSubmittingChange ? "Envoi…" : "Envoyer à l'administration"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT MODAL GATEWAY SIMULATOR */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 bg-[var(--color-fc-deep)]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="mobile-sheet bg-white rounded-t-3xl sm:rounded-3xl border border-[var(--color-fc-gray-light)] max-w-md w-full p-6 sm:p-8 overflow-y-auto space-y-6 animate-in zoom-in-95 duration-200 safe-bottom">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[var(--color-fc-primary)]" />
                <span>Régler une échéance en ligne</span>
              </h3>
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setPaymentSuccessReceipt(null);
                  setPaymentRequestReference(null);
                }}
                className="text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-gray-mid)] font-bold"
              >
                ✕
              </button>
            </div>

            {paymentRequestReference ? (
              <div className="text-center py-4 space-y-4">
                <div className="w-14 h-14 rounded-full bg-[var(--color-fc-surface)] text-[var(--color-fc-primary)] flex items-center justify-center mx-auto">
                  <Clock className="w-8 h-8" />
                </div>
                <h4 className="text-xl font-bold text-[var(--color-fc-black)]">Demande de paiement envoyée</h4>
                <p className="text-xs text-[var(--color-fc-gray-mid)] space-y-2">
                  <span className="block">
                    Votre paiement en ligne est <strong className="text-[var(--color-fc-primary)]">en attente de validation</strong> par notre équipe financière.
                  </span>
                  <span className="block font-mono font-bold text-[var(--color-fc-primary)] bg-[var(--color-fc-surface)] border border-blue-100 rounded-xl py-2">
                    Référence : {paymentRequestReference}
                  </span>
                  <span className="block">
                    Une fois confirmé, votre reçu officiel avec QR code sera disponible ici.
                  </span>
                </p>
                <div className="pt-2 flex flex-col gap-2">
                  <button
                    onClick={() => {
                      setShowPaymentModal(false);
                      setPaymentSuccessReceipt(null);
                      setPaymentRequestReference(null);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)] "
                  >
                    Fermer
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {/* Method selector */}
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1.5">Moyen de paiement :</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("MTN Mobile Money")}
                      className={`p-3 rounded-xl border text-center font-bold flex flex-col items-center gap-1 ${
                        paymentMethod === "MTN Mobile Money"
                          ? "border-[var(--color-fc-primary)] bg-[var(--color-fc-surface)] text-[var(--color-fc-black)] ring-2 ring-[var(--color-fc-primary)]"
                          : "border-[var(--color-fc-gray-light)] bg-white text-[var(--color-fc-gray-mid)]"
                      }`}
                    >
                      <Smartphone className="w-4 h-4 text-[var(--color-fc-primary)]" />
                      <span>MTN MoMo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod("Moov Money")}
                      className={`p-3 rounded-xl border text-center font-bold flex flex-col items-center gap-1 ${
                        paymentMethod === "Moov Money"
                          ? "border-[var(--color-fc-primary)] bg-[var(--color-fc-surface)] text-[var(--color-fc-black)] ring-2 ring-[var(--color-fc-primary)]"
                          : "border-[var(--color-fc-gray-light)] bg-white text-[var(--color-fc-gray-mid)]"
                      }`}
                    >
                      <Smartphone className="w-4 h-4 text-[var(--color-fc-primary)]" />
                      <span>Moov Money</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod("Carte Bancaire")}
                      className={`p-3 rounded-xl border text-center font-bold flex flex-col items-center gap-1 ${
                        paymentMethod === "Carte Bancaire"
                          ? "border-[var(--color-fc-primary)] bg-[var(--color-fc-primary)]/5 text-[var(--color-fc-black)] ring-2 ring-[var(--color-fc-primary)]"
                          : "border-[var(--color-fc-gray-light)] bg-white text-[var(--color-fc-gray-mid)]"
                      }`}
                    >
                      <CreditCard className="h-4 w-4 text-[var(--color-fc-primary)]" />
                      <span>Carte Visa</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">
                    Numéro de débit / Compte Mobile Money *
                  </label>
                  <input
                    type="text"
                    value={momoNumber}
                    onChange={(e) => setMomoNumber(e.target.value)}
                    className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)] text-sm font-semibold"
                  />
                  <span className="text-[10px] text-[var(--color-fc-gray-mid)]">
                    Bénin : indicatif +229 (MTN Bénin ou Moov Bénin)
                  </span>
                </div>

                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Montant à régler (FCFA) *</label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)] text-sm font-bold text-[var(--color-fc-black)]"
                  />
                </div>

                <div className="p-3 rounded-xl bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] text-[11px] text-[var(--color-fc-gray-mid)] space-y-1">
                  <div className="flex justify-between">
                    <span>Frais de passerelle :</span>
                    <strong className="text-emerald-600">0 FCFA (Offerts par FuturCraft)</strong>
                  </div>
                  <div className="flex justify-between font-bold text-[var(--color-fc-black)] pt-1 border-t border-[var(--color-fc-gray-light)]">
                    <span>Total débité :</span>
                    <span>{paymentAmount.toLocaleString("fr-FR")} FCFA</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    disabled={isProcessingPayment}
                    onClick={handleExecutePayment}
                    className="w-full py-3.5 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700  shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isProcessingPayment ? (
                      <span>Validation de la transaction en cours...</span>
                    ) : (
                      <>
                        <span>Confirmer le paiement de {paymentAmount.toLocaleString("fr-FR")} FCFA</span>
                        <CheckCircle2 className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* OFFICIAL DIGITAL RECEIPT PREVIEW MODAL (Printable / Downloadable) */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 bg-[var(--color-fc-deep)]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="mobile-sheet bg-white rounded-t-3xl sm:rounded-3xl border border-[var(--color-fc-gray-light)] max-w-xl w-full p-6 sm:p-10 space-y-6 my-0 sm:my-8 animate-in zoom-in-95 duration-200 print:border-none print:shadow-none safe-bottom">
            {/* Action header */}
            <div className="flex items-center justify-between print:hidden">
              <span className="text-xs font-bold text-[var(--color-fc-primary)] bg-[var(--color-fc-surface)] px-2.5 py-1 rounded-md">
                Reçu Numérique Certifié
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-[var(--color-fc-black)] bg-[var(--color-fc-bg)] hover:bg-[var(--color-fc-gray-light)] flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimer</span>
                </button>
                <button
                  onClick={() => setViewingReceipt(null)}
                  className="text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-gray-mid)] font-bold p-1"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Printable Receipt Certificate Container */}
            <div className="border-2 border-[var(--color-fc-gray-light)] rounded-2xl p-6 sm:p-8 space-y-6 relative bg-white">
              {/* Seal watermark */}
              <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
                <ShieldCheck className="w-80 h-80 text-blue-900" />
              </div>

              {/* Header */}
              <div className="flex items-start justify-between border-b border-[var(--color-fc-gray-light)] pb-4">
                <div>
                  <h2 className="text-xl font-black text-[var(--color-fc-black)]">FUTURCRAFT INSTITUT</h2>
                  <p className="text-[10px] uppercase font-bold text-[var(--color-fc-gray-mid)] tracking-wider">
                    Centre d&apos;Excellence aux Métiers du Numérique • Bénin
                  </p>
                  <p className="text-[10px] text-[var(--color-fc-gray-mid)]">
                    Godomey, Cotonou • IFU : 3202511489201 • contact@futurcraftinstitut.com
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-black text-[var(--color-fc-primary)] block">
                    {viewingReceipt.receiptNumber}
                  </span>
                  <span className="text-[10px] text-[var(--color-fc-gray-mid)] block">Date : {viewingReceipt.date}</span>
                </div>
              </div>

              {/* Student details */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[var(--color-fc-gray-mid)] block text-[10px]">Étudiant bénéficiaire :</span>
                  <strong className="text-[var(--color-fc-black)] text-sm block">
                    {data.student.firstName} {data.student.lastName}
                  </strong>
                  <span className="text-[var(--color-fc-gray-mid)] text-[11px] font-mono">
                    Matricule : {data.student.studentNumber}
                  </span>
                </div>

                <div>
                  <span className="text-[var(--color-fc-gray-mid)] block text-[10px]">Formation suivie :</span>
                  <strong className="text-[var(--color-fc-black)] text-xs block">
                    {data.formation?.title || "Formation Professionnelle"}
                  </strong>
                  <span className="text-[var(--color-fc-gray-mid)] text-[10px]">
                    {data.formation?.campus || "Campus Cotonou"}
                  </span>
                </div>
              </div>

              {/* Payment Details Box */}
              <div className="p-4 rounded-xl bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] text-xs space-y-2">
                <div className="flex justify-between items-center text-sm font-black text-[var(--color-fc-black)] pb-2 border-b border-[var(--color-fc-gray-light)]">
                  <span>MONTANT TOTAL ENCAISSÉ :</span>
                  <span className="text-emerald-600 text-lg">
                    {viewingReceipt.amount.toLocaleString("fr-FR")} FCFA
                  </span>
                </div>
                <div className="flex justify-between text-[var(--color-fc-gray-mid)] text-[11px]">
                  <span>Mode de règlement :</span>
                  <strong>{viewingReceipt.method}</strong>
                </div>
                <div className="flex justify-between text-[var(--color-fc-gray-mid)] text-[11px]">
                  <span>Référence de transaction :</span>
                  <span className="font-mono">{viewingReceipt.ref}</span>
                </div>
                <div className="flex justify-between text-[var(--color-fc-gray-mid)] text-[11px]">
                  <span>Statut légal :</span>
                  <strong className="text-emerald-700">PAYÉ &amp; ENCAISSÉ (SOLDE VALIDÉ)</strong>
                </div>
              </div>

              {/* QR Verification and Security code */}
              <div className="pt-2 flex items-center justify-between border-t border-[var(--color-fc-gray-light)] gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] text-[var(--color-fc-gray-mid)] uppercase font-bold block">
                    Code de vérification d&apos;authenticité :
                  </span>
                  <span className="font-mono font-bold text-xs text-[var(--color-fc-black)] bg-[var(--color-fc-bg)] px-2 py-0.5 rounded border border-[var(--color-fc-gray-light)]">
                    {viewingReceipt.verificationCode}
                  </span>
                  <span className="text-[10px] text-[var(--color-fc-gray-mid)] block pt-0.5">
                    Vérifiable sur : futurcraft.bj/recu/{viewingReceipt.receiptNumber}?code={viewingReceipt.verificationCode}
                  </span>
                </div>

                <div className="w-16 h-16 bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] rounded-lg flex items-center justify-center shrink-0">
                  <QrCode className="w-12 h-12 text-[var(--color-fc-black)]" />
                </div>
              </div>

              {/* Stamp and signature note */}
              <div className="pt-2 text-center text-[10px] text-[var(--color-fc-gray-mid)]">
                Document généré électroniquement sous mandat de la Direction Financière de FuturCraft Institut. Fait foi de quittance libératoire.
              </div>
            </div>
          </div>
        </div>
      )}

      {projectEditorOpen && (
        <ProjectEditorModal
          mode="student"
          uploadEndpoint="/api/student-upload"
          students={[{
            id: data.student.id,
            firstName: data.student.firstName,
            lastName: data.student.lastName,
            studentNumber: data.student.studentNumber,
          }]}
          project={editingProject}
          onClose={() => { setProjectEditorOpen(false); setEditingProject(null); }}
          onSaved={(saved, isEdit) => {
            if (isEdit) {
              setMyProjects((cur) => cur.map((p) => (p.id === saved?.id ? { ...p, ...saved } : p)));
            } else {
              setMyProjects((cur) => [saved, ...cur]);
            }
            setProjectEditorOpen(false);
            setEditingProject(null);
            window.alert("Projet soumis à l'administration. Vous serez notifié dès sa validation.");
          }}
        />
      )}
    </div>
  );
}
