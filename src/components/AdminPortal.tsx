"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  CreditCard,
  TrendingUp,
  Search,
  Plus,
  ShieldCheck,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Edit3,
  Printer,
  Building,
  Briefcase,
  Layers,
  ArrowUpRight,
  ChevronDown,
  RefreshCw,
  QrCode,
  LogOut,
  Handshake,
  FileText,
  FolderGit2,
  Pencil,
  Trash2,
  DollarSign,
  Bell,
  Mail,
  AlertCircle,
  Download,
  GraduationCap,
  Eye,
  History,
  Camera,
} from "lucide-react";
import { StarRatingInput, clampStarRating } from "@/components/StarRating";
import { getProfileCompleteness } from "@/lib/profile-completeness";
import { AdminLiveCharts } from "@/components/admin/AdminCharts";
import {
  BOURSE_POUR_ELLES_PAYABLE,
  BOURSE_POUR_ELLES_LABEL,
  isBoursePourEllesEligible,
  boursePourEllesEligibleLabels,
} from "@/lib/scholarship-math";

import { ReminderMonitor } from "./ReminderMonitor";
import { ProjectEditorModal, type ProjectEditorItem } from "./admin/ProjectEditorModal";

interface AdminStats {
  totalStudents: number;
  activeStudents: number;
  newInscriptions: number;
  totalExpectedAmount: number;
  totalCollectedAmount: number;
  totalRemainingAmount: number;
  recoveryRate: number;
  formationsCount: number;
}

interface StudentItem {
  id: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string | null;
  status: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  formationId: number;
  avatarUrl?: string | null;
  cvUrl?: string | null;
  profileVisible: boolean;
  validatedAt: Date | null;
  starRating?: number | null;
  galleryImages?: string | null;
  practiceVideoUrl?: string | null;
  moduleProgress?: string | null;
}

interface PaymentItem {
  id: number;
  receiptNumber: string;
  studentId: number;
  amount: number;
  paymentMethod: string;
  transactionRef: string;
  status: string;
  notes: string | null;
  recordedBy: string;
  paidAt: string;
  studentFirstName: string | null;
  studentLastName: string | null;
  studentNumber: string | null;
  formationTitle: string | null;
  verificationCode: string | null;
  scheduleId?: number | null;
}

interface PaymentRequestItem {
  id: number;
  studentId: number;
  amount: number;
  method: string;
  phone: string;
  status: string;
  reference: string;
  createdAt: string;
  studentFirstName: string | null;
  studentLastName: string | null;
  studentNumber: string | null;
}

interface FormationItem {
  id: number;
  slug: string;
  title: string;
  category: string;
  duration: string;
  price: number;
  registrationFee: number;
  installmentsCount: number;
  campus: string;
  mode: string;
  isActive: boolean | null;
  isPopular: boolean | null;
  imageUrl?: string | null;
}

interface PartnershipItem {
  id: number;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  partnershipType: string;
  message: string | null;
  status: string;
  createdAt: string;
}

interface ArticleItem {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImage: string;
  author: string;
  readTime: string;
  category: string;
  publishedAt: string;
}

interface StudentProjectItem {
  id: number;
  studentId: number | null;
  studentNumber: string | null;
  studentName: string | null;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  coverImage: string;
  galleryImages?: string | null;
  formationTitle: string;
  technologies: string;
  teamMembers: string;
  projectUrl: string | null;
  githubUrl: string | null;
  status?: string | null;
  adminNote?: string | null;
  isFeatured: boolean | null;
  createdAt?: Date | string;
}

interface AdmissionItem {
  id: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string | null;
  status: string;
  profileVisible: boolean;
  validationNote: string | null;
  validatedBy: string | null;
  formationTitle: string | null;
  formationSlug: string | null;
  verificationCode: string | null;
  candidateStatus: string | null;
  previousYear: string | null;
  previousStudentNumber: string | null;
  formationStartDate: string | null;
  avatarUrl?: string | null;
  cvUrl?: string | null;
  createdAt: string;
}

const AUDIT_ACTION_META: Record<string, { label: string; badge: string }> = {
  admin_login: { label: "Connexion admin", badge: "bg-slate-50 text-slate-700 border-slate-200" },
  admin_login_failed: { label: "Échec de connexion admin", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  upload_file: { label: "Fichier téléversé", badge: "bg-violet-50 text-violet-700 border-violet-200" },
  record_payment: { label: "Encaissement", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancel_payment: { label: "Annulation de paiement", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  transfer_payment: { label: "Transfert de paiement", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  confirm_payment_request: { label: "Confirmation paiement en ligne", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  reject_payment_request: { label: "Rejet paiement en ligne", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  validate_student: { label: "Validation dossier", badge: "bg-blue-50 text-blue-700 border-blue-200" },
  reject_student: { label: "Refus de dossier", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  create_student: { label: "Création d'étudiant", badge: "bg-blue-50 text-blue-700 border-blue-200" },
  update_student_profile: { label: "Modification de profil", badge: "bg-blue-50 text-blue-700 border-blue-200" },
  delete_student: { label: "Suppression d'étudiant", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  validate_scholarship: { label: "Validation de bourse", badge: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  apply_reduction: { label: "Réduction appliquée", badge: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  refuse_scholarship: { label: "Refus de bourse", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  update_formation: { label: "Modification de formation", badge: "bg-violet-50 text-violet-700 border-violet-200" },
  create_article: { label: "Article publié", badge: "bg-violet-50 text-violet-700 border-violet-200" },
  update_article: { label: "Article modifié", badge: "bg-violet-50 text-violet-700 border-violet-200" },
  delete_article: { label: "Article supprimé", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  create_project: { label: "Projet ajouté", badge: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  update_project: { label: "Projet modifié", badge: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  delete_project: { label: "Projet supprimé", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  validate_project: { label: "Projet validé", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  reject_project: { label: "Projet refusé", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  approve_change_request: { label: "Demande de modification acceptée", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  reject_change_request: { label: "Demande de modification refusée", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  create_staff_account: { label: "Compte personnel créé", badge: "bg-violet-50 text-violet-700 border-violet-200" },
  update_staff_account: { label: "Compte personnel modifié", badge: "bg-violet-50 text-violet-700 border-violet-200" },
  delete_staff_account: { label: "Compte personnel supprimé", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  notify_profile_incomplete: { label: "Relance profil incomplet", badge: "bg-amber-50 text-amber-800 border-amber-200" },
};

/** Badge « profil x/5 » : guide l'activation Entreprises et la campagne profils complets. */
function ProfileCompletenessBadge({ student }: { student: StudentItem }) {
  const comp = getProfileCompleteness(student);
  const title = comp.isComplete
    ? "Profil complet : prêt pour la page Entreprises"
    : `Profil incomplet (${comp.percent}%) — manque : ${comp.missing.map((m) => m.label).join(", ")}`;
  return (
    <span
      title={title}
      className={`mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
        comp.isComplete
          ? "bg-emerald-100 text-emerald-800"
          : "bg-amber-100 text-amber-800"
      }`}
    >
      Profil {comp.doneCount}/{comp.total}
      {comp.isComplete ? " ✓ complet" : ` — ${comp.percent}%`}
    </span>
  );
}

function auditActionMeta(action: string) {
  return (
    AUDIT_ACTION_META[action] || {
      label: action,
      badge: "bg-slate-50 text-slate-700 border-slate-200",
    }
  );
}

export function AdminPortal({
  initialStats,
  initialStudents,
  initialPayments,
  formationsList,
  initialPartnerships,
  initialArticles,
  initialProjects,
  currentAdmin,
}: {
  initialStats: AdminStats;
  initialStudents: StudentItem[];
  initialPayments: PaymentItem[];
  formationsList: FormationItem[];
  initialPartnerships: PartnershipItem[];
  initialArticles?: ArticleItem[];
  initialProjects: StudentProjectItem[];
  currentAdmin?: { name: string; role: string; userId: number } | null;
}) {
  const isSuperAdmin = !currentAdmin || currentAdmin.role === "super_admin";
  const actorName = currentAdmin?.name || "Administration FuturCraft (Super Admin)";
  const [stats, setStats] = useState<AdminStats>(initialStats);
  const [students, setStudents] = useState<StudentItem[]>(initialStudents);
  const [payments, setPayments] = useState<PaymentItem[]>(initialPayments);
  const [partnerships, setPartnerships] = useState<PartnershipItem[]>(initialPartnerships);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequestItem[]>([]);
  const [articles, setArticles] = useState<ArticleItem[]>(initialArticles || []);
  const [projects, setProjects] = useState<StudentProjectItem[]>(initialProjects);
  const [formations, setFormations] = useState<FormationItem[]>(formationsList);
  const [admissions, setAdmissions] = useState<AdmissionItem[]>([]);

  const [activeTab, setActiveTab] = useState<"dashboard" | "validations" | "etudiants" | "paiements" | "formations" | "articles" | "projects" | "changeRequests" | "roles" | "partenariats" | "rappels" | "bourses" | "audit">("etudiants");

  // Student change requests (profile/payment changes needing validation)
  interface ChangeRequestItem {
    id: number;
    studentId: number;
    payload: string;
    paymentNote: string | null;
    status: string;
    adminNote: string | null;
    reviewedBy: string | null;
    createdAt: string;
    reviewedAt: string | null;
    studentNumber: string;
    studentName: string;
    studentFirstName: string;
    studentLastName: string;
  }
  const [changeRequests, setChangeRequests] = useState<ChangeRequestItem[]>([]);
  const [reviewingChangeId, setReviewingChangeId] = useState<number | null>(null);

  const loadChangeRequests = async () => {
    try {
      const res = await fetch("/api/admin/change-requests");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setChangeRequests(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const router = useRouter();

  // Load online payment requests on mount
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/payment-requests").then((r) => r.json()),
      fetch("/api/admin/admissions").then((r) => r.json()),
      fetch("/api/admin/change-requests").then((r) => r.ok ? r.json() : []),
    ])
      .then(([reqData, admData, crData]) => {
        if (!cancelled) {
          if (Array.isArray(reqData)) setPaymentRequests(reqData);
          if (Array.isArray(admData)) setAdmissions(admData);
          if (Array.isArray(crData)) setChangeRequests(crData);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/");
  };

  // Filters & Search for students
  const [searchStudent, setSearchStudent] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [formationFilter, setFormationFilter] = useState("all");

  // Payment correction (cancel / transfer) — undo mistakes after validation
  const [busyPaymentId, setBusyPaymentId] = useState<number | null>(null);
  const [transferTarget, setTransferTarget] = useState<PaymentItem | null>(null);
  const [transferStudentQuery, setTransferStudentQuery] = useState("");
  const [transferStudentId, setTransferStudentId] = useState<string>("");
  const [transferNote, setTransferNote] = useState("");
  const [isTransferring, setIsTransferring] = useState(false);

  const handleCancelPayment = async (payment: PaymentItem) => {
    const note = window.prompt(
      `Annuler le paiement ${payment.receiptNumber} de ${payment.amount.toLocaleString("fr-FR")} FCFA (${payment.studentFirstName} ${payment.studentLastName}) ?\n\nLes soldes seront restaurés et le reçu retiré. Motif (facultatif) :`
    );
    if (note === null) return;
    setBusyPaymentId(payment.id);
    try {
      const res = await fetch(`/api/admin/payments/${payment.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur lors de l'annulation");
      await reloadData();
      alert("Paiement annulé : les soldes de l'étudiant ont été restaurés.");
    } catch (e: any) {
      alert(e?.message || "Erreur lors de l'annulation");
    } finally {
      setBusyPaymentId(null);
    }
  };

  const openTransferModal = (payment: PaymentItem) => {
    setTransferTarget(payment);
    setTransferStudentQuery("");
    setTransferStudentId("");
    setTransferNote("");
  };

  const handleTransferPayment = async () => {
    if (!transferTarget) return;
    const targetId = Number(transferStudentId);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      alert("Sélectionnez l'étudiant destinataire du paiement.");
      return;
    }
    setIsTransferring(true);
    try {
      const res = await fetch(`/api/admin/payments/${transferTarget.id}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: targetId, note: transferNote }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur lors du transfert");
      setTransferTarget(null);
      await reloadData();
      alert("Paiement transféré : les soldes des deux étudiants ont été mis à jour et les deux ont été notifiés.");
    } catch (e: any) {
      alert(e?.message || "Erreur lors du transfert");
    } finally {
      setIsTransferring(false);
    }
  };

  // Manual payment recording modal
  const [showManualPaymentModal, setShowManualPaymentModal] = useState(false);
  const [manualPayStudentId, setManualPayStudentId] = useState<number>(students[0]?.id || 1);
  const [manualPayAmount, setManualPayAmount] = useState<number>(50000);
  const [manualPayMethod, setManualPayMethod] = useState<string>("Caisse / Espèces");
  const [manualPayNotes, setManualPayNotes] = useState<string>("Règlement physique à la caisse du campus de Cotonou");
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);

  // Manual student creation modal
  const [showNewStudentModal, setShowNewStudentModal] = useState(false);
  const [newStudentForm, setNewStudentForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    city: "Cotonou",
    formationId: formationsList[0]?.id || 1,
    studyLevel: "BAC",
    previousDiploma: "Baccalauréat",
  });
  const [isCreatingStudent, setIsCreatingStudent] = useState(false);

  // Edit status modal
  const [selectedStudentForStatus, setSelectedStudentForStatus] = useState<StudentItem | null>(null);
  const [newStatusValue, setNewStatusValue] = useState("");

  // Admission (validation) modal
  const [validationTarget, setValidationTarget] = useState<AdmissionItem | null>(null);
  const [validationAction, setValidationAction] = useState<"validate" | "reject">("validate");
  const [validationNote, setValidationNote] = useState("");
  const [validationBusy, setValidationBusy] = useState(false);

  const pendingValidations = admissions.filter((a) => a.status === "preinscrit").length;

  // ===== Scholarships (Bourses) =====
  interface ScholarshipItem {
    id: number;
    studentNumber: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    status: string;
    totalAmount: number;
    paidAmount: number;
    remainingAmount: number;
    isScholarshipCandidate: boolean;
    scholarshipStatus: string;
    scholarshipType: string | null;
    scholarshipProvider: string | null;
    scholarshipPercent: number | null;
    scholarshipPayableAmount: number | null;
    scholarshipJustificationUrl: string | null;
    scholarshipDeclaredAt: string | null;
    scholarshipValidatedBy: string | null;
    scholarshipAdminNote: string | null;
    formationTitle: string | null;
    formationSlug: string | null;
  }
  const [scholarships, setScholarships] = useState<ScholarshipItem[]>([]);
  const [scholarshipsLoaded, setScholarshipsLoaded] = useState(false);
  const [scholarshipAction, setScholarshipAction] = useState<{ item: ScholarshipItem; mode: "validate" | "refuse" } | null>(null);

  // Direct reduction (apply without prior declaration)
  const [reductionTarget, setReductionTarget] = useState<{ id: number; firstName: string; lastName: string; totalAmount: number; paidAmount: number; remainingAmount: number; formationTitle: string | null; formationSlug: string | null } | null>(null);
  const [reductionPayable, setReductionPayable] = useState(String(BOURSE_POUR_ELLES_PAYABLE));
  const [reductionNote, setReductionNote] = useState("");
  const [reductionBusy, setReductionBusy] = useState(false);

  // Start date edit
  const [startDateTarget, setStartDateTarget] = useState<{ id: number; firstName: string; lastName: string; formationStartDate: string | null } | null>(null);
  const [startDateValue, setStartDateValue] = useState("");
  const [startDateBusy, setStartDateBusy] = useState(false);

  // Edit student profile
  const [editingStudent, setEditingStudent] = useState<AdmissionItem | null>(null);
  const [editForm, setEditForm] = useState<{
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    city: string;
    formationId: number;
    status: string;
    formationStartDate: string;
  }>({ firstName: "", lastName: "", email: "", phone: "", city: "", formationId: 0, status: "actif", formationStartDate: "" });
  const [editBusy, setEditBusy] = useState(false);
  const [editUploadBusy, setEditUploadBusy] = useState(false);

  // Delete student
  const [deleteTarget, setDeleteTarget] = useState<AdmissionItem | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [scholarshipPayable, setScholarshipPayable] = useState(String(BOURSE_POUR_ELLES_PAYABLE));
  const [scholarshipActionNote, setScholarshipActionNote] = useState("");
  const [scholarshipBusy, setScholarshipBusy] = useState(false);

  // ===== Audit logs =====
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditLoaded, setAuditLoaded] = useState(false);
  const loadAuditLogs = async () => {
    try {
      const res = await fetch("/api/admin/audit?limit=100");
      if (!res.ok) return;
      const d = await res.json();
      setAuditLogs(Array.isArray(d) ? d : []);
      setAuditLoaded(true);
    } catch (e) {
      console.error(e);
    }
  };

  const pendingScholarships = scholarships.filter((s) => s.scholarshipStatus === "declared").length;

  const loadScholarships = async () => {
    try {
      const res = await fetch("/api/admin/scholarships");
      if (!res.ok) return;
      const d = await res.json();
      setScholarships(Array.isArray(d) ? d : []);
      setScholarshipsLoaded(true);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => void loadScholarships(), 0);
    return () => clearTimeout(t);
  }, []);

  const handleScholarshipAction = async () => {
    if (!scholarshipAction) return;
    setScholarshipBusy(true);
    try {
      const res = await fetch("/api/admin/scholarships", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: scholarshipAction.item.id,
          action: scholarshipAction.mode,
          payableAmount: Number(scholarshipPayable),
          note: scholarshipActionNote.trim() || undefined,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors du traitement");
      window.alert(
        scholarshipAction.mode === "validate"
          ? "Bourse validée. L&apos;échéancier et le solde ont été recalculés."
          : "Déclaration de bourse refusée."
      );
      setScholarshipAction(null);
      setScholarshipActionNote("");
      await loadScholarships();
    } catch (e: any) {
      window.alert(e?.message || "Erreur");
    } finally {
      setScholarshipBusy(false);
    }
  };

  const handleApplyReduction = async () => {
    if (!reductionTarget) return;
    const p = Number(reductionPayable);
    if (!Number.isFinite(p) || p <= 0) {
      window.alert("Montant à payer invalide");
      return;
    }
    setReductionBusy(true);
    try {
      const res = await fetch("/api/admin/scholarships", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: reductionTarget.id,
          action: "apply",
          payableAmount: p,
          note: reductionNote.trim() || undefined,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de l'application de la réduction");
      window.alert("Réduction appliquée. L'échéancier et le solde ont été recalculés.");
      setReductionTarget(null);
      setReductionNote("");
      await loadScholarships();
    } catch (e: any) {
      window.alert(e?.message || "Erreur");
    } finally {
      setReductionBusy(false);
    }
  };

  const handleSaveStartDate = async () => {
    if (!startDateTarget) return;
    setStartDateBusy(true);
    try {
      const res = await fetch(`/api/students/${startDateTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formationStartDate: startDateValue || null }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de la mise à jour");
      setStartDateTarget(null);
      window.alert("Date de rentrée mise à jour.");
    } catch (e: any) {
      window.alert(e?.message || "Erreur");
    } finally {
      setStartDateBusy(false);
    }
  };

  const openEditStudent = (a: AdmissionItem) => {
    const formation = formationsList.find((f) => f.slug === a.formationSlug || f.title === a.formationTitle);
    setEditForm({
      firstName: a.firstName,
      lastName: a.lastName,
      email: a.email,
      phone: a.phone,
      city: a.city || "",
      formationId: formation?.id || formationsList[0]?.id || 0,
      status: a.status,
      formationStartDate: a.formationStartDate || "",
    });
    setEditingStudent(a);
  };

  const handleSaveStudent = async () => {
    if (!editingStudent) return;
    setEditBusy(true);
    try {
      const res = await fetch(`/api/students/${editingStudent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de la mise à jour");
      window.alert("Profil étudiant mis à jour (filière, coordonnées et statut).");
      setEditingStudent(null);
      await reloadData();
    } catch (e: any) {
      window.alert(e?.message || "Erreur");
    } finally {
      setEditBusy(false);
    }
  };

  const handleAdminStudentFileUpload = async (kind: "avatar" | "cv", file: File) => {
    if (!editingStudent) return;
    setEditUploadBusy(true);
    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);
      const up = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const upData = await up.json().catch(() => ({}));
      if (!up.ok || !upData.url) throw new Error(upData.error || "Échec de l'envoi du fichier");

      const res = await fetch(`/api/students/${editingStudent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(kind === "avatar" ? { avatarUrl: upData.url } : { cvUrl: upData.url }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Échec de l'enregistrement du fichier");
      window.alert(kind === "avatar" ? "Photo de l'étudiant mise à jour." : "CV de l'étudiant mis à jour.");
      await reloadData();
      const refreshed = (await fetch("/api/students").then((r) => r.json()).catch(() => null)) as any[] | null;
      const updated = Array.isArray(refreshed)
        ? refreshed.find((s) => s.id === editingStudent.id)
        : null;
      if (updated) setEditingStudent({ ...editingStudent, avatarUrl: updated.avatarUrl, cvUrl: updated.cvUrl });
    } catch (e: any) {
      window.alert(e?.message || "Erreur lors du téléversement");
    } finally {
      setEditUploadBusy(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!deleteTarget) return;
    if (deleteConfirm.trim().toUpperCase() !== "SUPPRIMER") {
      window.alert("Tapez SUPPRIMER pour confirmer la suppression définitive.");
      return;
    }
    setDeleteBusy(true);
    try {
      const res = await fetch(`/api/students/${deleteTarget.id}`, { method: "DELETE" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de la suppression");
      window.alert("Profil étudiant supprimé définitivement.");
      setDeleteTarget(null);
      setDeleteConfirm("");
      await reloadData();
    } catch (e: any) {
      window.alert(e?.message || "Erreur");
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleOpenValidation = (a: AdmissionItem, action: "validate" | "reject") => {
    setValidationTarget(a);
    setValidationAction(action);
    setValidationNote("");
    setValidationBusy(false);
  };

  const handleConfirmValidation = async () => {
    if (!validationTarget) return;
    setValidationBusy(true);
    try {
      const res = await fetch("/api/admin/admissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: validationTarget.id,
          action: validationAction,
          note: validationNote.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur lors de la validation");
      await reloadData();
      setValidationTarget(null);
      setValidationNote("");
    } catch (e: any) {
      console.error(e);
      window.alert(e.message || "Erreur lors de la validation");
    } finally {
      setValidationBusy(false);
    }
  };

  // Formation edit modal
  const [editingFormation, setEditingFormation] = useState<FormationItem | null>(null);
  const [formationForm, setFormationForm] = useState({
    title: "",
    duration: "",
    price: 0,
    registrationFee: 0,
    installmentsCount: 3,
    campus: "",
    mode: "",
    isActive: true,
    isPopular: false,
    imageUrl: "",
  });
  const [formationImageBusy, setFormationImageBusy] = useState(false);
  const [isSavingFormation, setIsSavingFormation] = useState(false);

  // Article editor modal
  const [articleModalOpen, setArticleModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<ArticleItem | null>(null);
  const [articleForm, setArticleForm] = useState({
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    coverImage: "",
    author: "",
    readTime: "5 min de lecture",
    category: "",
    publishedAt: "",
  });
  const [projectEditorOpen, setProjectEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectEditorItem | null>(null);
  // Dossier validé (indépendamment de l'activation publique du profil Entreprises).
  const validatedStudents = students.filter(
    (student) =>
      student.validatedAt &&
      ["inscrit", "actif", "termine", "alumni"].includes(student.status)
  );

  // Filter students
  const filteredStudents = students.filter((s) => {
    const query = searchStudent.toLowerCase();
    const matchesSearch =
      query === "" ||
      s.firstName.toLowerCase().includes(query) ||
      s.lastName.toLowerCase().includes(query) ||
      s.studentNumber.toLowerCase().includes(query) ||
      s.email.toLowerCase().includes(query) ||
      s.phone.toLowerCase().includes(query);

    const matchesStatus = statusFilter === "all" || s.status === statusFilter;
    const matchesFormation =
      formationFilter === "all" || s.formationId === Number(formationFilter);

    return matchesSearch && matchesStatus && matchesFormation;
  });

  // Reload data helper
  const reloadData = async () => {
    try {
      const [resStats, resStudents, resPayments, resPartnerships, resPaymentRequests, resAdmissions] = await Promise.all([
        fetch("/api/admin/stats").then((r) => r.json()),
        fetch("/api/students").then((r) => r.json()),
        fetch("/api/payments").then((r) => r.json()),
        fetch("/api/partnerships").then((r) => r.json()),
        fetch("/api/payment-requests").then((r) => r.json()),
        fetch("/api/admin/admissions").then((r) => r.json()),
      ]);
      setStats(resStats);
      setStudents(resStudents);
      setPayments(resPayments);
      setPartnerships(resPartnerships);
      setPaymentRequests(resPaymentRequests);
      if (Array.isArray(resAdmissions)) setAdmissions(resAdmissions);
      void loadScholarships();
    } catch (e) {
      console.error(e);
    }
  };

  // Handle payment request: confirm / reject
  const [processingRequestId, setProcessingRequestId] = useState<number | null>(null);
  const handlePaymentRequestAction = async (id: number, action: "confirmer" | "rejeter") => {
    if (!window.confirm(action === "confirmer" ? "Confirmer ce paiement et générer le reçu officiel ?" : "Rejeter cette demande de paiement ?")) return;
    setProcessingRequestId(id);
    try {
      const res = await fetch(`/api/payment-requests/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        window.alert(data.error || "Erreur lors du traitement");
      }
      await reloadData();
    } catch (e) {
      console.error(e);
      window.alert("Erreur réseau lors du traitement");
    } finally {
      setProcessingRequestId(null);
    }
  };

  // Open formation edit modal
  const openFormationEditor = (f: FormationItem) => {
    setEditingFormation(f);
    setFormationForm({
      title: f.title,
      duration: f.duration,
      price: f.price,
      registrationFee: f.registrationFee,
      installmentsCount: f.installmentsCount,
      campus: f.campus,
      mode: f.mode,
      isActive: f.isActive !== null ? f.isActive : true,
      isPopular: f.isPopular !== null ? f.isPopular : false,
      imageUrl: f.imageUrl || "",
    });
  };

  // Save formation modifications
  const handleSaveFormation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFormation) return;
    setIsSavingFormation(true);
    try {
      const res = await fetch(`/api/formations/${editingFormation.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formationForm.title,
          duration: formationForm.duration,
          price: Number(formationForm.price),
          registrationFee: Number(formationForm.registrationFee),
          installmentsCount: Number(formationForm.installmentsCount),
          campus: formationForm.campus,
          mode: formationForm.mode,
          isActive: formationForm.isActive,
          isPopular: formationForm.isPopular,
          imageUrl: formationForm.imageUrl.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur mise à jour");
      setFormations((prev) =>
        prev.map((f) => (f.slug === editingFormation.slug ? { ...f, ...data.formation } : f))
      );
      setEditingFormation(null);
      alert("Formation mise à jour avec succès !");
    } catch (err: any) {
      alert(err.message || "Erreur");
    } finally {
      setIsSavingFormation(false);
    }
  };

  // Upload de la photo de couverture d'une filière
  const handleFormationImageUpload = async (file: File) => {
    setFormationImageBusy(true);
    try {
      const fd = new FormData();
      fd.append("kind", "formation");
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.url) throw new Error(d.error || "Échec du téléversement de l'image");
      setFormationForm((p) => ({ ...p, imageUrl: d.url }));
    } catch (e: any) {
      alert(e?.message || "Erreur lors du téléversement de l'image");
    } finally {
      setFormationImageBusy(false);
    }
  };

  // Open article editor (create or edit)
  const openArticleEditor = (article: ArticleItem | null) => {
    setEditingArticle(article);
    setArticleForm(
      article
        ? {
            title: article.title,
            slug: article.slug,
            excerpt: article.excerpt,
            content: article.content,
            coverImage: article.coverImage,
            author: article.author,
            readTime: article.readTime,
            category: article.category,
            publishedAt: article.publishedAt,
          }
        : {
            title: "",
            slug: "",
            excerpt: "",
            content: "",
            coverImage: "",
            author: "Équipe Pédagogique FuturCraft",
            readTime: "5 min de lecture",
            category: "",
            publishedAt: new Date().toISOString().slice(0, 10),
          }
    );
    setArticleModalOpen(true);
  };

  // Save article (create or update)
  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingArticle ? `/api/articles/${editingArticle.slug}` : "/api/articles";
      const res = await fetch(url, {
        method: editingArticle ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: articleForm.title,
          slug: articleForm.slug,
          excerpt: articleForm.excerpt,
          content: articleForm.content,
          coverImage: articleForm.coverImage,
          author: articleForm.author,
          readTime: articleForm.readTime,
          category: articleForm.category,
          publishedAt: articleForm.publishedAt,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur enregistrement article");

      if (editingArticle) {
        setArticles((prev) =>
          prev.map((a) =>
            a.slug === editingArticle.slug ? { ...a, ...data.article } : a
          )
        );
      } else {
        setArticles((prev) => [data.article, ...prev]);
      }
      setArticleModalOpen(false);
      alert(editingArticle ? "Article mis à jour !" : "Article créé !");
    } catch (err: any) {
      alert(err.message || "Erreur");
    }
  };

  // Delete article
  const handleDeleteArticle = async (article: ArticleItem) => {
    if (!window.confirm(`Supprimer l&apos;article « ${article.title} » ?`)) return;
    try {
      const res = await fetch(`/api/articles/${article.slug}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Erreur suppression");
      setArticles((prev) => prev.filter((a) => a.slug !== article.slug));
      alert("Article supprimé.");
    } catch (err: any) {
      alert(err.message || "Erreur");
    }
  };

  const handleProjectSaved = (saved: any, isEdit: boolean) => {
    if (isEdit) {
      setProjects((current) => current.map((p) => (p.id === saved?.id ? { ...p, ...saved } : p)));
    } else {
      setProjects((current) => [saved, ...current]);
    }
    setProjectEditorOpen(false);
    setEditingProject(null);
    alert(isEdit ? "Projet mis à jour." : "Projet publié. Il est visible sur le site car l'étudiant est validé.");
  };

  const [reviewingProjectId, setReviewingProjectId] = useState<number | null>(null);

  const handleReviewProject = async (project: StudentProjectItem, action: "approve" | "reject") => {
    if (action === "reject") {
      const note = window.prompt("Motif du refus (facultatif, visible par l'étudiant) :") || "";
      setReviewingProjectId(project.id);
      try {
        const res = await fetch(`/api/admin/projects/${project.id}/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, note }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Erreur lors du refus");
        setProjects((cur) => cur.map((p) => (p.id === project.id ? { ...p, status: "rejete", adminNote: note.trim() || null } : p)));
        alert("Projet refusé ; l'étudiant a été notifié.");
      } catch (e: any) {
        alert(e?.message || "Erreur lors du refus");
      } finally {
        setReviewingProjectId(null);
      }
      return;
    }

    setReviewingProjectId(project.id);
    try {
      const res = await fetch(`/api/admin/projects/${project.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur lors de la validation");
      setProjects((cur) => cur.map((p) => (p.id === project.id ? { ...p, status: "publie", adminNote: null } : p)));
      alert("Projet validé et publié sur la galerie publique.");
    } catch (e: any) {
      alert(e?.message || "Erreur lors de la validation");
    } finally {
      setReviewingProjectId(null);
    }
  };

  const handleReviewChangeRequest = async (request: ChangeRequestItem, action: "approve" | "reject") => {
    const note =
      action === "reject"
        ? window.prompt("Raison du refus (facultatif, visible par l'étudiant) :") || ""
        : window.confirm("Appliquer les modifications demandées au profil de l'étudiant ?")
        ? ""
        : null;
    if (note === null) return; // admin cancelled approval

    setReviewingChangeId(request.id);
    try {
      const res = await fetch(`/api/admin/change-requests/${request.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur lors du traitement");
      setChangeRequests((cur) =>
        cur.map((r) =>
          r.id === request.id
            ? { ...r, status: action === "approve" ? "approuvee" : "rejete", adminNote: note.trim() || null }
            : r
        )
      );
      alert(
        action === "approve"
          ? "Demande validée : les modifications ont été appliquées au profil de l'étudiant."
          : "Demande refusée : l'étudiant a été notifié."
      );
    } catch (e: any) {
      alert(e?.message || "Erreur lors du traitement");
    } finally {
      setReviewingChangeId(null);
    }
  };

  const handleDeleteProject = async (project: StudentProjectItem) => {
    if (!window.confirm(`Supprimer le projet « ${project.title} » ?`)) return;
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur lors de la suppression");
      setProjects((current) => current.filter((item) => item.id !== project.id));
    } catch (error) {
      alert(error instanceof Error ? error.message : "Erreur lors de la suppression");
    }
  };

  // Submit manual payment
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRecordingPayment(true);

    try {
      const recordedByStaff = actorName;

      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: manualPayStudentId,
          amount: manualPayAmount,
          paymentMethod: manualPayMethod,
          recordedBy: recordedByStaff,
          notes: manualPayNotes,
        }),
      });

      if (!res.ok) throw new Error("Erreur enregistrement paiement");
      await reloadData();
      setShowManualPaymentModal(false);
      alert("Paiement enregistré et reçu généré avec succès !");
    } catch (err: any) {
      alert(err.message || "Erreur");
    } finally {
      setIsRecordingPayment(false);
    }
  };

  // Create manual student
  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentForm.firstName || !newStudentForm.lastName || !newStudentForm.phone || !newStudentForm.email) {
      alert("Veuillez renseigner tous les champs obligatoires.");
      return;
    }

    setIsCreatingStudent(true);
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStudentForm),
      });

      if (!res.ok) throw new Error("Erreur création étudiant");
      await reloadData();
      setShowNewStudentModal(false);
      alert("Nouvel étudiant créé et matricule généré avec succès !");
    } catch (err: any) {
      alert(err.message || "Erreur");
    } finally {
      setIsCreatingStudent(false);
    }
  };

  // Update student status
  const handleUpdateStatus = async () => {
    if (!selectedStudentForStatus || !newStatusValue) return;

    try {
      const res = await fetch(`/api/students/${selectedStudentForStatus.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatusValue }),
      });
      if (res.ok) {
        await reloadData();
        setSelectedStudentForStatus(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // ===== VOIR / HISTORIQUE (fiche étudiant complète) =====
  const [studentDetail, setStudentDetail] = useState<any | null>(null);
  const [studentDetailMode, setStudentDetailMode] = useState<"voir" | "historique">("voir");
  const [studentDetailLoading, setStudentDetailLoading] = useState(false);
  const [busyStudentActionId, setBusyStudentActionId] = useState<number | null>(null);

  const openStudentDetail = async (student: StudentItem, mode: "voir" | "historique") => {
    setStudentDetailMode(mode);
    setStudentDetail(null);
    setStudentDetailLoading(true);
    try {
      const res = await fetch(`/api/students/${student.id}`);
      if (!res.ok) throw new Error("Impossible de charger la fiche de l'étudiant");
      setStudentDetail(await res.json());
    } catch (e: any) {
      alert(e?.message || "Erreur lors du chargement");
    } finally {
      setStudentDetailLoading(false);
    }
  };

  // ===== ÉVALUER (1-5 étoiles) =====
  const handleRateStudent = async (student: StudentItem, rating: number) => {
    setBusyStudentActionId(student.id);
    try {
      const res = await fetch(`/api/students/${student.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ starRating: rating }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de l'évaluation");
      setStudents((prev) => prev.map((s) => (s.id === student.id ? { ...s, starRating: rating } : s)));
      setStudentDetail((prev: any) =>
        prev?.student?.id === student.id ? { ...prev, student: { ...prev.student, starRating: rating } } : prev
      );
    } catch (e: any) {
      alert(e?.message || "Erreur lors de l'évaluation");
    } finally {
      setBusyStudentActionId(null);
    }
  };

  // ===== ACTIVER / DÉSACTIVER le profil public (page Entreprises) =====
  const handleToggleProfileVisible = async (student: StudentItem) => {
    const next = !student.profileVisible;
    if (next && !["inscrit", "actif", "termine", "alumni"].includes(student.status)) {
      alert("Seul un étudiant validé peut être activé sur la page Entreprises.");
      return;
    }
    setBusyStudentActionId(student.id);
    try {
      const res = await fetch(`/api/students/${student.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileVisible: next }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de la mise à jour");
      setStudents((prev) => prev.map((s) => (s.id === student.id ? { ...s, profileVisible: next } : s)));
      setAdmissions((prev) => prev.map((a) => (a.id === student.id ? { ...a, profileVisible: next } : a)));
      setStudentDetail((prev: any) =>
        prev?.student?.id === student.id ? { ...prev, student: { ...prev.student, profileVisible: next } } : prev
      );
    } catch (e: any) {
      alert(e?.message || "Erreur lors de la mise à jour");
    } finally {
      setBusyStudentActionId(null);
    }
  };

  // ===== RELANCER un profil incomplet (notification dans l'espace étudiant) =====
  const handleNotifyProfile = async (student: StudentItem) => {
    setBusyStudentActionId(student.id);
    try {
      const res = await fetch("/api/admin/notify-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: student.id }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de l'envoi de la relance");
      alert(`Relance envoyée à ${student.firstName} ${student.lastName} (profil complété à ${d.percent}%). Il verra la notification dans son espace étudiant.`);
    } catch (e: any) {
      alert(e?.message || "Erreur lors de l'envoi de la relance");
    } finally {
      setBusyStudentActionId(null);
    }
  };

  // ===== Comptes du personnel (créés par le super-admin : Agent Administratif…) =====
  interface StaffAccountItem { id: number; name: string; email: string; phone: string | null; role: string; isActive: boolean; createdAt: string }
  const [staffAccounts, setStaffAccounts] = useState<StaffAccountItem[]>([]);
  const [staffAccountsLoaded, setStaffAccountsLoaded] = useState(false);
  const [staffForm, setStaffForm] = useState({ name: "", email: "", phone: "", password: "", role: "agent" });
  const [staffBusy, setStaffBusy] = useState(false);

  const loadStaffAccounts = async () => {
    try {
      const res = await fetch("/api/admin/accounts");
      if (res.ok) setStaffAccounts(await res.json());
      setStaffAccountsLoaded(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateStaffAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.name.trim() || !staffForm.email.trim() || staffForm.password.length < 8) {
      alert("Nom, email identifiant et mot de passe (8 caractères minimum) requis.");
      return;
    }
    setStaffBusy(true);
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(staffForm),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de la création du compte");
      setStaffAccounts((prev) => [...prev, d.account]);
      setStaffForm({ name: "", email: "", phone: "", password: "", role: "agent" });
      alert("Compte créé. L'utilisateur peut se connecter avec son email et son mot de passe.");
    } catch (err: any) {
      alert(err?.message || "Erreur lors de la création du compte");
    } finally {
      setStaffBusy(false);
    }
  };

  const handleStaffPatch = async (id: number, patch: Record<string, unknown>, successMsg: string) => {
    setStaffBusy(true);
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur de mise à jour du compte");
      setStaffAccounts((prev) => prev.map((a) => (a.id === id ? { ...a, ...d.account } : a)));
      alert(successMsg);
    } catch (err: any) {
      alert(err?.message || "Erreur");
    } finally {
      setStaffBusy(false);
    }
  };

  const handleDeleteStaffAccount = async (account: StaffAccountItem) => {
    if (!window.confirm(`Supprimer définitivement le compte de ${account.name} (${account.email}) ?`)) return;
    setStaffBusy(true);
    try {
      const res = await fetch(`/api/admin/accounts?id=${account.id}`, { method: "DELETE" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Erreur lors de la suppression");
      setStaffAccounts((prev) => prev.filter((a) => a.id !== account.id));
    } catch (err: any) {
      alert(err?.message || "Erreur lors de la suppression");
    } finally {
      setStaffBusy(false);
    }
  };

  // Update partnership request status
  const handlePartnerStatusChange = async (id: number, status: string) => {
    try {
      const res = await fetch(`/api/partnerships`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setPartnerships((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status } : p))
        );
      } else {
        await reloadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="admin-portal min-h-screen bg-[var(--color-fc-bg)] py-8">
      <div className="page-container space-y-6">
        {/* Top bar with Role Switcher */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-[var(--color-fc-deep)] p-4 text-white shadow-lg sm:p-5 md:flex-row">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-fc-primary)] text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                Console d&apos;Administration FuturCraft
                <span className="rounded border border-white/20 bg-white/10 px-2 py-0.5 text-xs font-normal text-[var(--color-fc-cyan)]">
                  v1.2
                </span>
              </h1>
              <p className="text-xs text-[var(--color-fc-gray-mid)]">
                Supervision des inscriptions, encaissements, cursus et délivrance des reçus
              </p>
            </div>
          </div>

          {/* Session réelle : compte connecté (le rôle n'est plus simulé) */}
          <div className="flex items-center gap-2 bg-white/10 px-3 py-2 rounded-xl border border-white/15 text-xs">
            <span className="text-[var(--color-fc-gray-mid)] font-semibold">Connecté :</span>
            <span className="font-bold text-white">{actorName}</span>
            <span className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white">
              {currentAdmin?.role === "agent"
                ? "Agent Administratif"
                : currentAdmin?.role === "financier"
                ? "Caissier / Financier"
                : currentAdmin?.role === "admin"
                ? "Administrateur"
                : "Super Admin"}
            </span>
          </div>

          <button
            onClick={handleLogout}
            title="Se déconnecter"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-300 hover:text-white hover:bg-red-600/20 border border-white/15 hover:border-red-500/40 transition-all"
          >
            <LogOut className="w-4 h-4" />
            Déconnexion
          </button>
        </div>

        {/* Tab Navigation — ordre demandé : étudiants, paiements, validations, bourses, demandes de modification, formations, projets, audit, puis le reste */}
        <div className="flex items-center gap-2 overflow-x-auto rounded-2xl border border-[var(--color-fc-gray-light)] bg-white px-2 pb-1 text-xs font-bold shadow-sm scrollbar-none">
          <button
            onClick={() => setActiveTab("etudiants")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "etudiants"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Gestion des Étudiants ({students.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("paiements")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "paiements"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Administration et paiement ({payments.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("validations")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "validations"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Validations</span>
            {pendingValidations > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[var(--color-fc-surface)]0 text-white text-[10px] font-black">
                {pendingValidations}
              </span>
            )}
          </button>

          <button
            onClick={() => { setActiveTab("bourses"); if (!scholarshipsLoaded) void loadScholarships(); }}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "bourses"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Bourses</span>
            {pendingScholarships > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black">
                {pendingScholarships}
              </span>
            )}
          </button>

          <button
            onClick={() => { setActiveTab("changeRequests"); void loadChangeRequests(); }}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "changeRequests"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <Edit3 className="w-4 h-4" />
            <span>Demande de modification ({changeRequests.length})</span>
            {changeRequests.filter((r) => r.status === "en_attente").length > 0 && (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                {changeRequests.filter((r) => r.status === "en_attente").length} en attente
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("formations")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "formations"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Formations et tarifs ({formations.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("projects")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "projects"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <FolderGit2 className="w-4 h-4" />
            <span>Projet étudiant ({projects.length})</span>
            {projects.filter((p) => !p.status || p.status === "en_attente").length > 0 && (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                {projects.filter((p) => !p.status || p.status === "en_attente").length} à valider
              </span>
            )}
          </button>

          <button
            onClick={() => { setActiveTab("audit"); if (!auditLoaded) void loadAuditLogs(); }}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "audit"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Audit</span>
          </button>

          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "dashboard"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Tableau de Bord &amp; Recouvrement</span>
          </button>

          <button
            onClick={() => setActiveTab("articles")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "articles"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Blog &amp; Actualités ({articles.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("partenariats")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "partenariats"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <Handshake className="w-4 h-4" />
            <span>Demandes de Partenariat ({partnerships.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab("roles"); if (!staffAccountsLoaded) void loadStaffAccounts(); }}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "roles"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Gestion des Rôles & Permissions</span>
          </button>

          <button
            onClick={() => setActiveTab("rappels")}
            className={`px-4 py-3 border-b-2 whitespace-nowrap transition-all flex items-center gap-2 ${
              activeTab === "rappels"
                ? "border-[var(--color-fc-primary)] text-[var(--color-fc-primary)]"
                : "border-transparent text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)]"
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Suivi des Rappels</span>
          </button>
        </div>

        {/* 29. TAB DASHBOARD */}
        {activeTab === "dashboard" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Pending scholarship declarations banner */}
            {pendingScholarships > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-amber-800">
                    {pendingScholarships} déclaration{pendingScholarships > 1 ? "s" : ""} de bourse en attente de confirmation
                  </p>
                  <p className="text-xs text-amber-700 mt-1">
                    Des étudiants ont déclaré une bourse. Confirmez-les pour appliquer la réduction et recalculer le solde.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("bourses")}
                  className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-700"
                >
                  Traiter les bourses
                </button>
              </div>
            )}

            {/* Live charts */}
            <AdminLiveCharts />

            {/* KPI Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white p-6 rounded-2xl border border-[var(--color-fc-gray-light)]  space-y-1">
                <span className="text-xs font-bold text-[var(--color-fc-gray-mid)] uppercase tracking-wider block">
                  Dossiers en attente
                </span>
                <div className="text-3xl font-black text-[var(--color-fc-primary)]">{pendingValidations}</div>
                <div className="flex items-center gap-2 text-xs pt-1">
                  <button
                    onClick={() => setActiveTab("validations")}
                    className="text-[var(--color-fc-primary)] font-bold hover:underline"
                  >
                    Valider les comptes →
                  </button>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-[var(--color-fc-gray-light)]  space-y-1">
                <span className="text-xs font-bold text-[var(--color-fc-gray-mid)] uppercase tracking-wider block">
                  Total Étudiants
                </span>
                <div className="text-3xl font-black text-[var(--color-fc-black)]">{stats.totalStudents}</div>
                <div className="flex items-center gap-2 text-xs pt-1">
                  <span className="text-emerald-600 font-bold">{stats.activeStudents} actifs</span>
                  <span className="text-white/60">•</span>
                  <span className="text-[var(--color-fc-primary)] font-semibold">{stats.newInscriptions} préinscrits</span>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-[var(--color-fc-gray-light)]  space-y-1">
                <span className="text-xs font-bold text-[var(--color-fc-gray-mid)] uppercase tracking-wider block">
                  Montant Encaissé (FCFA)
                </span>
                <div className="text-3xl font-black text-emerald-600">
                  {stats.totalCollectedAmount.toLocaleString("fr-FR")}
                </div>
                <span className="text-xs text-[var(--color-fc-gray-mid)] block pt-1">
                  Taux de recouvrement : <strong>{stats.recoveryRate}%</strong>
                </span>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-[var(--color-fc-gray-light)]  space-y-1">
                <span className="text-xs font-bold text-[var(--color-fc-gray-mid)] uppercase tracking-wider block">
                  Reste à Percevoir
                </span>
                <div className="text-3xl font-black text-rose-600">
                  {stats.totalRemainingAmount.toLocaleString("fr-FR")}
                </div>
                <span className="text-xs text-[var(--color-fc-gray-mid)] block pt-1">
                  Sur <strong>{stats.totalExpectedAmount.toLocaleString("fr-FR")} FCFA</strong> prévus
                </span>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-[var(--color-fc-gray-light)]  space-y-1">
                <span className="text-xs font-bold text-[var(--color-fc-gray-mid)] uppercase tracking-wider block">
                  Cursus Ouverts
                </span>
                <div className="text-3xl font-black text-[var(--color-fc-primary)]">{stats.formationsCount}</div>
                <span className="text-xs text-[var(--color-fc-gray-mid)] block pt-1">
                  Tous campus (Godomey, Supermarché O Bénin Avant pk14)
                </span>
              </div>
            </div>

            {/* Quick Actions & Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Recent Payments Table */}
              <div className="lg:col-span-8 bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[var(--color-fc-black)]">Derniers Encaissements Enregistrés</h3>
                  <button
                    onClick={() => setActiveTab("paiements")}
                    className="text-xs font-bold text-[var(--color-fc-primary)] hover:underline"
                  >
                    Voir tous les encaissements →
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[var(--color-fc-gray-light)] text-[var(--color-fc-gray-mid)] text-[11px] font-bold">
                      <tr>
                        <th className="py-2">Reçu N°</th>
                        <th className="py-2">Étudiant</th>
                        <th className="py-2">Filière</th>
                        <th className="py-2">Montant</th>
                        <th className="py-2">Mode</th>
                        <th className="py-2">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                      {payments.slice(0, 5).map((p) => (
                        <tr key={p.id} className="hover:bg-[var(--color-fc-bg)]">
                          <td className="py-2.5 font-mono font-bold text-[var(--color-fc-primary)]">
                            <Link href={`/recu/${p.receiptNumber}?code=${encodeURIComponent(p.verificationCode || "")}`} target="_blank" className="hover:underline">
                              {p.receiptNumber}
                            </Link>
                          </td>
                          <td className="py-2.5 font-semibold text-[var(--color-fc-black)]">
                            {p.studentFirstName} {p.studentLastName}
                          </td>
                          <td className="py-2.5 text-[var(--color-fc-gray-mid)] truncate max-w-[150px]">
                            {p.formationTitle || "Formation"}
                          </td>
                          <td className="py-2.5 font-bold text-emerald-600">
                            {p.amount.toLocaleString("fr-FR")} FCFA
                          </td>
                          <td className="py-2.5 text-[var(--color-fc-gray-mid)]">{p.paymentMethod}</td>
                          <td className="py-2.5 text-[var(--color-fc-gray-mid)]">{p.paidAt}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Action shortcuts */}
              <div className="lg:col-span-4 bg-white rounded-2xl border border-[var(--color-fc-gray-light)] p-6  space-y-4">
                <h3 className="text-base font-bold text-[var(--color-fc-black)]">Opérations Rapides</h3>
                <div className="space-y-2.5">
                  <button
                    onClick={() => setShowManualPaymentModal(true)}
                    className="w-full p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-600" />
                      Encaisser un paiement physique
                    </span>
                    <Plus className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setShowNewStudentModal(true)}
                    className="w-full p-3 rounded-xl bg-[var(--color-fc-surface)] hover:bg-blue-100 border border-[var(--color-fc-primary)]/20 text-blue-800 text-xs font-bold flex items-center justify-between transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[var(--color-fc-primary)]" />
                      Inscrire un étudiant au guichet
                    </span>
                    <Plus className="w-4 h-4" />
                  </button>

                  <Link
                    href="/recu"
                    className="w-full p-3 rounded-xl bg-[var(--color-fc-bg)] hover:bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] text-[var(--color-fc-black)] text-xs font-bold flex items-center justify-between transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-[var(--color-fc-gray-mid)]" />
                      Vérifier l&apos;authenticité d&apos;un reçu
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[var(--color-fc-gray-mid)]" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 31. TAB VALIDATIONS D&apos;ADMISSION */}
        {activeTab === "validations" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Validation des Comptes Étudiants</h2>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">
                  Chaque nouvel étudiant doit être validé avant de pouvoir se connecter. L&apos;affichage sur la page Entreprises reste ensuite désactivé : activez le profil manuellement (bouton « ACTIVER PROFIL ») depuis Gestion des étudiants.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                  pendingValidations > 0 ? "bg-[var(--color-fc-surface)] text-[var(--color-fc-black)]" : "bg-emerald-100 text-emerald-800"
                }`}>
                  {pendingValidations > 0 ? `${pendingValidations} dossiers en attente` : "Aucun dossier en attente"}
                </span>
              </div>
            </div>

            {/* Pending validations */}
            {pendingValidations > 0 && (
              <div className="bg-white rounded-2xl border border-[var(--color-fc-primary)]/20 overflow-hidden ">
                <div className="bg-[var(--color-fc-surface)] px-5 py-3 border-b border-[var(--color-fc-primary)]/20 flex items-center justify-between">
                  <span className="text-sm font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Dossiers en attente de validation
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--color-fc-bg)] border-b border-[var(--color-fc-gray-light)] text-[var(--color-fc-gray-mid)] font-bold uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="py-3 px-4">Matricule</th>
                        <th className="py-3 px-4">Étudiant</th>
                        <th className="py-3 px-4">Contact</th>
                        <th className="py-3 px-4">Formation</th>
                        <th className="py-3 px-4">Date d&apos;inscription</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                      {admissions.filter((a) => a.status === "preinscrit").map((a) => (
                        <tr key={a.id} className="hover:bg-[var(--color-fc-surface)] transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-[var(--color-fc-primary)]">{a.studentNumber}</td>
                          <td className="py-3 px-4">
                            <strong className="text-[var(--color-fc-black)] block">{a.firstName} {a.lastName}</strong>
                            <span className="text-[10px] text-[var(--color-fc-gray-mid)]">{a.city || "Cotonou"}</span>
                          </td>
                          <td className="py-3 px-4 text-[var(--color-fc-gray-mid)]">
                            <div>{a.phone}</div>
                            <div className="text-[10px] text-[var(--color-fc-gray-mid)]">{a.email}</div>
                          </td>
                          <td className="py-3 px-4 text-[var(--color-fc-gray-mid)]">{a.formationTitle || "—"}</td>
                          <td className="py-3 px-4 text-[var(--color-fc-gray-mid)] text-[10px]">
                            {a.createdAt ? new Date(a.createdAt).toLocaleDateString("fr-FR") : "—"}
                          </td>
                          <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={() => handleOpenValidation(a, "validate")}
                              className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors"
                            >
                              Valider
                            </button>
                            <button
                              onClick={() => handleOpenValidation(a, "reject")}
                              className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors"
                            >
                              Rejeter
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Recent reviews (validated / rejected) */}
            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] overflow-hidden ">
              <div className="px-5 py-3 border-b border-[var(--color-fc-gray-light)] flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Dossiers traités récemment
                </span>
              </div>
              {admissions.filter((a) => a.status !== "preinscrit").length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--color-fc-gray-mid)]">
                  Aucun dossier traité pour le moment.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--color-fc-bg)] border-b border-[var(--color-fc-gray-light)] text-[var(--color-fc-gray-mid)] font-bold uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="py-3 px-4">Matricule</th>
                        <th className="py-3 px-4">Étudiant</th>
                        <th className="py-3 px-4">Formation</th>
                        <th className="py-3 px-4">Statut</th>
                        <th className="py-3 px-4">Note</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                      {admissions
                        .filter((a) => a.status !== "preinscrit")
                        .slice(0, 20)
                        .map((a) => (
                          <tr key={a.id} className="hover:bg-[var(--color-fc-bg)]/70 transition-colors">
                            <td className="py-3 px-4 font-mono font-bold text-[var(--color-fc-primary)]">{a.studentNumber}</td>
                            <td className="py-3 px-4">
                              <strong className="text-[var(--color-fc-black)] block">{a.firstName} {a.lastName}</strong>
                              <span className="text-[10px] text-[var(--color-fc-gray-mid)]">{a.email}</span>
                            </td>
                            <td className="py-3 px-4 text-[var(--color-fc-gray-mid)]">{a.formationTitle || "—"}</td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  a.status === "inscrit" || a.status === "actif" || a.status === "termine"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : a.status === "rejete"
                                    ? "bg-rose-100 text-rose-700"
                                    : "bg-[var(--color-fc-bg)] text-[var(--color-fc-gray-mid)]"
                                }`}
                              >
                                {a.status === "inscrit" && "Validé (inscrit)"}
                                {a.status === "actif" && "Actif"}
                                {a.status === "termine" && "Formation terminée"}
                                {a.status === "rejete" && "Rejeté"}
                                {!["inscrit", "actif", "termine", "rejete"].includes(a.status) && a.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-[var(--color-fc-gray-mid)] italic max-w-[220px]">
                              {a.validationNote || "—"}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {["inscrit", "actif"].includes(a.status) &&
                                isBoursePourEllesEligible((a as any).formationSlug) && (
                                <button
                                  onClick={() =>
                                    setReductionTarget({
                                      id: a.id,
                                      firstName: a.firstName,
                                      lastName: a.lastName,
                                      totalAmount: (a as any).totalAmount || 0,
                                      paidAmount: (a as any).paidAmount || 0,
                                      remainingAmount: (a as any).remainingAmount || 0,
                                      formationTitle: a.formationTitle || null,
                                      formationSlug: (a as any).formationSlug || null,
                                    })
                                  }
                                  className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-white bg-[var(--color-fc-primary)] hover:bg-[var(--color-fc-deep)] transition-colors"
                                >
                                  Bourse / Réduction
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setStartDateTarget({
                                    id: a.id,
                                    firstName: a.firstName,
                                    lastName: a.lastName,
                                    formationStartDate: (a as any).formationStartDate || null,
                                  });
                                  setStartDateValue((a as any).formationStartDate || "");
                                }}
                                className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-[var(--color-fc-primary)] bg-[var(--color-fc-surface)] border border-[var(--color-fc-primary)]/20 hover:bg-[var(--color-fc-primary)]/10 transition-colors"
                              >
                                📅 Rentrée
                              </button>
                              <button
                                onClick={() => openEditStudent(a)}
                                className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-[var(--color-fc-black)] bg-white border border-[var(--color-fc-gray-light)] hover:border-[var(--color-fc-primary)]/30 transition-colors"
                              >
                                Modifier
                              </button>
                              <button
                                onClick={() => { setDeleteTarget(a); setDeleteConfirm(""); }}
                                className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors"
                              >
                                Supprimer
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB GESTION DES BOURSES */}
        {activeTab === "bourses" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-[var(--color-fc-black)]">Gestion des Bourses — {BOURSE_POUR_ELLES_LABEL}</h2>
                <p className="text-xs text-[var(--color-fc-gray-mid)] mt-1">
                  Éligible uniquement pour : {boursePourEllesEligibleLabels()}. À la confirmation, l&apos;échéancier et le solde restant sont recalculés automatiquement (100 000 FCFA à payer).
                </p>
              </div>
              <button
                onClick={() => void loadScholarships()}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-4 py-2.5 text-xs font-bold text-[var(--color-fc-black)] hover:border-[var(--color-fc-primary)]/30"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Actualiser
              </button>
            </div>

            {scholarships.length === 0 ? (
              <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-10 text-center text-sm text-[var(--color-fc-gray-mid)]">
                Aucune déclaration de bourse pour le moment.
              </div>
            ) : (
              <div className="space-y-4">
                {scholarships.map((s) => (
                  <div key={s.id} className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-5">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-[var(--color-fc-black)]">
                            {s.firstName} {s.lastName}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--color-fc-gray-mid)]">{s.studentNumber}</span>
                          {!isBoursePourEllesEligible(s.formationSlug) && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                              Formation non éligible
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              s.scholarshipStatus === "declared"
                                ? "bg-amber-100 text-amber-800"
                                : s.scholarshipStatus === "valide"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {s.scholarshipStatus === "declared"
                              ? "En attente de confirmation"
                              : s.scholarshipStatus === "valide"
                              ? `Validée — ${(s.scholarshipPayableAmount ?? BOURSE_POUR_ELLES_PAYABLE).toLocaleString("fr-FR")} FCFA à payer`
                              : "Refusée"}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--color-fc-gray-mid)]">
                          {s.formationTitle || "—"} • Total : {(s.totalAmount || 0).toLocaleString("fr-FR")} FCFA •
                          Payé : {(s.paidAmount || 0).toLocaleString("fr-FR")} FCFA • Reste :{" "}
                          {(s.remainingAmount || 0).toLocaleString("fr-FR")} FCFA
                        </p>
                        <p className="text-xs text-[var(--color-fc-black)]">
                          Type : <strong>{s.scholarshipType || "—"}</strong>
                          {s.scholarshipProvider ? ` • Organisme : ${s.scholarshipProvider}` : ""}
                        </p>
                        {s.scholarshipDeclaredAt && (
                          <p className="text-[11px] text-[var(--color-fc-gray-mid)]">
                            Déclarée le {new Date(s.scholarshipDeclaredAt).toLocaleDateString("fr-FR")}
                            {s.scholarshipValidatedBy ? ` • Traité par ${s.scholarshipValidatedBy}` : ""}
                          </p>
                        )}
                        {s.scholarshipAdminNote && (
                          <p className="text-[11px] text-[var(--color-fc-gray-mid)]">Note : {s.scholarshipAdminNote}</p>
                        )}
                        {s.scholarshipJustificationUrl && (
                          <a
                            href={s.scholarshipJustificationUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--color-fc-primary)] hover:underline"
                          >
                            <FileText className="w-3.5 h-3.5" /> Voir le justificatif
                          </a>
                        )}
                      </div>

                      {s.scholarshipStatus === "declared" && (
                        <div className="flex flex-col gap-2 lg:items-end">
                          {!isBoursePourEllesEligible(s.formationSlug) && (
                            <span className="text-[10px] font-bold text-rose-600">
                              Formation non éligible à la {BOURSE_POUR_ELLES_LABEL}
                            </span>
                          )}
                          <button
                            onClick={() => { setScholarshipAction({ item: s, mode: "validate" }); setScholarshipPayable(String(BOURSE_POUR_ELLES_PAYABLE)); setScholarshipActionNote(""); }}
                            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-fc-deep)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Confirmer la bourse
                          </button>
                          <button
                            onClick={() => { setScholarshipAction({ item: s, mode: "refuse" }); setScholarshipActionNote(""); }}
                            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-100"
                          >
                            <AlertCircle className="w-3.5 h-3.5" /> Refuser
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {scholarshipAction && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setScholarshipAction(null)}>
                <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                  <h3 className="text-base font-bold text-[var(--color-fc-black)]">
                    {scholarshipAction.mode === "validate" ? `Confirmer ${BOURSE_POUR_ELLES_LABEL}` : "Refuser la déclaration"}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--color-fc-gray-mid)]">
                    {scholarshipAction.item.firstName} {scholarshipAction.item.lastName} —{" "}
                    {scholarshipAction.item.formationTitle || "—"} • Total :{" "}
                    {(scholarshipAction.item.totalAmount || 0).toLocaleString("fr-FR")} FCFA
                  </p>

                  {scholarshipAction.mode === "validate" && (
                    <label className="mt-4 block">
                      <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">
                        {BOURSE_POUR_ELLES_LABEL} — Montant à payer par l&apos;étudiant (FCFA) *
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={scholarshipPayable}
                        onChange={(e) => setScholarshipPayable(e.target.value)}
                        className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]"
                      />
                      <span className="mt-2 block text-[11px] leading-5 text-[var(--color-fc-gray-mid)]">
                        Montant à payer : <strong>{(Number(scholarshipPayable) || 0).toLocaleString("fr-FR")} FCFA</strong>, quelle que soit la formation.{" "}
                        Montant couvert par la bourse :{" "}
                        <strong>
                          {Math.max(0, (scholarshipAction.item.totalAmount || 0) - (Number(scholarshipPayable) || 0)).toLocaleString("fr-FR")} FCFA
                        </strong>{" "}
                        • Nouveau solde :{" "}
                        <strong>
                          {Math.max(0, (Number(scholarshipPayable) || 0) - (scholarshipAction.item.paidAmount || 0)).toLocaleString("fr-FR")} FCFA
                        </strong>
                      </span>
                    </label>
                  )}

                  <label className="mt-4 block">
                    <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">
                      Note pour l&apos;étudiant {scholarshipAction.mode === "refuse" ? "(motif)" : "(optionnel)"}
                    </span>
                    <textarea
                      rows={3}
                      value={scholarshipActionNote}
                      onChange={(e) => setScholarshipActionNote(e.target.value)}
                      className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]"
                    />
                  </label>

                  <div className="mt-5 flex items-center justify-end gap-3">
                    <button
                      onClick={() => setScholarshipAction(null)}
                      className="rounded-xl border border-[var(--color-fc-gray-light)] px-4 py-2.5 text-xs font-bold text-[var(--color-fc-black)]"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={() => void handleScholarshipAction()}
                      disabled={scholarshipBusy}
                      className={`rounded-xl px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60 ${
                        scholarshipAction.mode === "validate" ? "bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)]" : "bg-rose-600 hover:bg-rose-700"
                      }`}
                    >
                      {scholarshipBusy ? "Traitement..." : scholarshipAction.mode === "validate" ? "Valider la bourse" : "Refuser la déclaration"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB AUDIT LOG */}
        {activeTab === "audit" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-[var(--color-fc-black)]">Historique des dernières actions</h2>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">
                  Traçabilité complète : chaque action admin (encaissements, statuts, projets, contenus…) est journalisée ici.
                </p>
              </div>
              <button onClick={() => void loadAuditLogs()} className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-4 py-2.5 text-xs font-bold text-[var(--color-fc-black)] hover:border-[var(--color-fc-primary)]/30">
                <RefreshCw className="w-3.5 h-3.5" /> Actualiser
              </button>
            </div>
            {/* Résumé de revue hebdomadaire (sur les événements chargés) */}
            {(() => {
              // Fenêtre des 7 derniers jours calculée depuis l'événement le plus récent
              // (évite Date.now() pendant le rendu).
              const latestTs = auditLogs.reduce((max: number, l: any) => {
                const t = l.created_at ? new Date(l.created_at).getTime() : 0;
                return Number.isFinite(t) && t > max ? t : max;
              }, 0);
              const weekAgo = latestTs - 7 * 24 * 60 * 60 * 1000;
              const inWeek = auditLogs.filter((l: any) => l.created_at && new Date(l.created_at).getTime() >= weekAgo);
              const count = (pred: (l: any) => boolean) => inWeek.filter(pred).length;
              const cards = [
                { label: "Actions (7 jours)", value: inWeek.length, cls: "text-[var(--color-fc-black)]" },
                { label: "Connexions admin", value: count((l) => l.action === "admin_login"), cls: "text-emerald-700" },
                { label: "Échecs de connexion", value: count((l) => l.action === "admin_login_failed"), cls: count((l) => l.action === "admin_login_failed") > 0 ? "text-rose-600" : "text-[var(--color-fc-black)]" },
                { label: "Comptes personnel (créés/modifiés/supprimés)", value: count((l) => ["create_staff_account", "update_staff_account", "delete_staff_account"].includes(l.action)), cls: "text-violet-700" },
                { label: "Relances profils incomplets", value: count((l) => l.action === "notify_profile_incomplete"), cls: "text-amber-700" },
              ];
              return (
                <div>
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                    {cards.map((c) => (
                      <div key={c.label} className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-4">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">{c.label}</span>
                        <span className={`mt-1 block text-2xl font-black ${c.cls}`}>{c.value}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-[var(--color-fc-gray-mid)]">Revue hebdomadaire : vérifiez surtout les échecs de connexion et les changements de comptes personnel. Calculé sur les {auditLogs.length} événement(s) chargé(s) (100 derniers).</p>
                </div>
              );
            })()}
            <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--color-fc-deep)] text-white">
                    <tr>
                      <th className="px-4 py-3">Date & heure</th>
                      <th className="px-4 py-3">Acteur</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Cible</th>
                      <th className="px-4 py-3">Détails</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                    {auditLogs.length === 0 ? (
                      <tr><td colSpan={5} className="px-4 py-8 text-center text-[var(--color-fc-gray-mid)]">Aucun événement pour le moment.</td></tr>
                    ) : auditLogs.map((l: any) => {
                      const meta = auditActionMeta(l.action);
                      return (
                        <tr key={l.id} className="hover:bg-[var(--color-fc-bg)]">
                          <td className="px-4 py-2 whitespace-nowrap text-[var(--color-fc-gray-mid)]">
                            {l.created_at ? new Date(l.created_at).toLocaleString("fr-FR") : "—"}
                          </td>
                          <td className="px-4 py-2 font-semibold text-[var(--color-fc-black)]">{l.actor}</td>
                          <td className="px-4 py-2">
                            <span className={`inline-flex rounded-lg border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                              {meta.label}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-[var(--color-fc-gray-mid)]">
                            {l.target_type ? `${l.target_type} #${l.target_id || ""}` : "—"}
                          </td>
                          <td className="px-4 py-2 max-w-xs truncate text-[var(--color-fc-black)]" title={l.details || ""}>
                            {l.details || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 26 & 30. TAB GESTION DES ÉTUDIANTS */}
        {activeTab === "etudiants" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Exports */}
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/api/admin/export?kind=students"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-4 py-2.5 text-xs font-bold text-[var(--color-fc-black)] hover:border-[var(--color-fc-primary)]/30"
              >
                <Download className="w-3.5 h-3.5" /> Exporter étudiants (CSV)
              </a>
              <a
                href="/api/admin/export?kind=payments"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white px-4 py-2.5 text-xs font-bold text-[var(--color-fc-black)] hover:border-[var(--color-fc-primary)]/30"
              >
                <Download className="w-3.5 h-3.5" /> Exporter paiements (CSV)
              </a>
            </div>
            {/* Header + Add Student button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Répertoire des Candidats &amp; Étudiants</h2>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">
                  Recherchez par nom, matricule, téléphone et gérez les statuts d&apos;admission.
                </p>
              </div>

              <button
                onClick={() => setShowNewStudentModal(true)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)]  flex items-center gap-2 self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Inscrire un nouvel étudiant</span>
              </button>
            </div>

            {/* 30. RECHERCHE & FILTRES RAPIDES */}
            <div className="bg-white p-4 rounded-2xl border border-[var(--color-fc-gray-light)]  grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 text-[var(--color-fc-gray-mid)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Rechercher par nom, matricule FC-..., email, téléphone..."
                  value={searchStudent}
                  onChange={(e) => setSearchStudent(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)]/50 text-xs"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white text-xs text-[var(--color-fc-black)]"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="preinscrit">En attente de validation</option>
                  <option value="rejete">Rejetés</option>
                  <option value="inscrit">Inscrits (validés)</option>
                  <option value="actif">Étudiants actifs</option>
                  <option value="suspendu">Suspendus</option>
                  <option value="termine">Formation terminée</option>
                  <option value="alumni">Alumni (diplômés)</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  value={formationFilter}
                  onChange={(e) => setFormationFilter(e.target.value)}
                  className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white text-xs text-[var(--color-fc-black)]"
                >
                  <option value="all">Toutes les formations</option>
                  {formations.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Students Table */}
            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] overflow-hidden ">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--color-fc-bg)] border-b border-[var(--color-fc-gray-light)] text-[var(--color-fc-gray-mid)] font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Matricule</th>
                      <th className="py-3 px-4">Étudiant</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Statut</th>
                      <th className="py-3 px-4">Payé / Total</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                    {filteredStudents.map((st) => (
                      <tr key={st.id} className="hover:bg-[var(--color-fc-bg)]/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[var(--color-fc-primary)]">
                          {st.studentNumber}
                        </td>
                        <td className="py-3 px-4">
                          <strong className="text-[var(--color-fc-black)] block">
                            {st.firstName} {st.lastName}
                          </strong>
                          <span className="text-[10px] text-[var(--color-fc-gray-mid)]">{st.city || "Cotonou"}</span>
                          {st.profileVisible && (
                            <span className="mt-0.5 block text-[10px] font-bold text-emerald-600">● Profil public actif (Entreprises)</span>
                          )}
                          <ProfileCompletenessBadge student={st} />
                        </td>
                        <td className="py-3 px-4 text-[var(--color-fc-gray-mid)]">
                          <div>{st.phone}</div>
                          <div className="text-[10px] text-[var(--color-fc-gray-mid)]">{st.email}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              st.status === "actif"
                                ? "bg-emerald-100 text-emerald-800"
                                : st.status === "inscrit" || st.status === "termine" || st.status === "alumni"
                                ? "bg-emerald-100 text-emerald-700"
                                : st.status === "preinscrit"
                                ? "bg-[var(--color-fc-surface)] text-[var(--color-fc-black)]"
                                : st.status === "rejete"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-[var(--color-fc-bg)] text-[var(--color-fc-gray-mid)]"
                            }`}
                          >
                            {st.status === "preinscrit" && "En attente de validation"}
                            {!["preinscrit"].includes(st.status) && st.status}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-[var(--color-fc-black)]">
                            {st.paidAmount.toLocaleString("fr-FR")} / {st.totalAmount.toLocaleString("fr-FR")} FCFA
                          </div>
                          <div className="text-[10px] text-rose-600">
                            Reste : {st.remainingAmount.toLocaleString("fr-FR")} FCFA
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => void openStudentDetail(st, "voir")}
                              className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-fc-deep)] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[var(--color-fc-primary)] transition-colors"
                            >
                              <Eye className="h-3.5 w-3.5" /> VOIR
                            </button>
                            <button
                              type="button"
                              onClick={() => void openStudentDetail(st, "historique")}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-fc-primary)]/30 bg-[var(--color-fc-surface)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--color-fc-primary)] hover:bg-blue-100 transition-colors"
                            >
                              <History className="h-3.5 w-3.5" /> HISTORIQUE
                            </button>
                            <button
                              type="button"
                              disabled={busyStudentActionId === st.id}
                              onClick={() => void handleToggleProfileVisible(st)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors disabled:opacity-50 ${
                                st.profileVisible
                                  ? "bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100"
                                  : "bg-emerald-600 text-white hover:bg-emerald-700"
                              }`}
                            >
                              {st.profileVisible ? "DÉSACTIVER PROFIL" : "ACTIVER PROFIL"}
                            </button>
                            {getProfileCompleteness(st).missing.length > 0 && (
                              <button
                                type="button"
                                disabled={busyStudentActionId === st.id}
                                onClick={() => void handleNotifyProfile(st)}
                                title="Envoyer une notification invitant l'étudiant à compléter son profil"
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100 transition-colors disabled:opacity-50"
                              >
                                <Bell className="h-3.5 w-3.5" /> RELANCER
                              </button>
                            )}
                            <span
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1"
                              title="Évaluer l'étudiant (1 à 5 étoiles)"
                            >
                              <span className="text-[10px] font-black uppercase text-amber-700">Évaluer</span>
                              <StarRatingInput
                                value={clampStarRating(st.starRating ?? 1)}
                                busy={busyStudentActionId === st.id}
                                onRate={(r) => void handleRateStudent(st, r)}
                              />
                            </span>
                            <button
                              onClick={() => {
                                setSelectedStudentForStatus(st);
                                setNewStatusValue(st.status);
                              }}
                              className="text-xs font-bold text-[var(--color-fc-primary)] hover:underline"
                            >
                              Changer statut
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 27. TAB ADMINISTRATION DES PAIEMENTS */}
        {activeTab === "paiements" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Registre Comptable &amp; Encaissements</h2>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">
                  Enregistrez les versements en espèces à la caisse ou validez les paiements Mobile Money.
                </p>
              </div>

              <button
                onClick={() => setShowManualPaymentModal(true)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700  flex items-center gap-2 self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Enregistrer un versement (Caisse / MoMo)</span>
              </button>
            </div>

            {/* Online payment requests */}
            {(() => {
              const pending = paymentRequests.filter((r) => r.status === "en_attente");
              return (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[var(--color-fc-primary)]" />
                      Demandes de paiement en ligne
                      {pending.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[var(--color-fc-surface)] text-[var(--color-fc-primary)] text-[11px] font-bold">
                          {pending.length} en attente
                        </span>
                      )}
                    </h3>
                  </div>

                  {paymentRequests.length === 0 ? (
                    <div className="p-6 bg-white rounded-2xl border border-[var(--color-fc-gray-light)] text-center text-xs text-[var(--color-fc-gray-mid)]">
                      Aucune demande de paiement en ligne pour le moment.
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] overflow-hidden ">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[var(--color-fc-bg)] border-b border-[var(--color-fc-gray-light)] text-[var(--color-fc-gray-mid)] font-bold uppercase tracking-wider text-[11px]">
                            <tr>
                              <th className="py-3 px-4">Référence</th>
                              <th className="py-3 px-4">Étudiant</th>
                              <th className="py-3 px-4">Montant</th>
                              <th className="py-3 px-4">Moyen</th>
                              <th className="py-3 px-4">N° Mobile Money</th>
                              <th className="py-3 px-4">Date</th>
                              <th className="py-3 px-4">Statut</th>
                              <th className="py-3 px-4 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                            {paymentRequests.map((r) => (
                              <tr key={r.id} className="hover:bg-[var(--color-fc-bg)]/70 transition-colors">
                                <td className="py-3 px-4 font-mono font-bold text-[var(--color-fc-primary)]">{r.reference}</td>
                                <td className="py-3 px-4 font-semibold text-[var(--color-fc-black)]">
                                  {r.studentFirstName} {r.studentLastName} ({r.studentNumber})
                                </td>
                                <td className="py-3 px-4 font-extrabold text-emerald-600">
                                  {r.amount.toLocaleString("fr-FR")} FCFA
                                </td>
                                <td className="py-3 px-4">
                                  <span className="px-2 py-0.5 rounded bg-[var(--color-fc-bg)] text-[var(--color-fc-black)] font-medium text-[11px]">
                                    {r.method}
                                  </span>
                                </td>
                                <td className="py-3 px-4 font-mono text-[var(--color-fc-gray-mid)]">{r.phone}</td>
                                <td className="py-3 px-4 text-[var(--color-fc-gray-mid)]">{new Date(r.createdAt).toLocaleString("fr-FR")}</td>
                                <td className="py-3 px-4">
                                  {r.status === "en_attente" ? (
                                    <span className="px-2 py-0.5 rounded bg-[var(--color-fc-surface)] text-[var(--color-fc-primary)] font-bold text-[11px]">
                                      En attente
                                    </span>
                                  ) : r.status === "valide" ? (
                                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[11px]">
                                      Validé
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-bold text-[11px]">
                                      Rejeté
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  {r.status === "en_attente" ? (
                                    <div className="flex items-center justify-end gap-2">
                                      <button
                                        onClick={() => handlePaymentRequestAction(r.id, "confirmer")}
                                        disabled={processingRequestId === r.id}
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Confirmer
                                      </button>
                                      <button
                                        onClick={() => handlePaymentRequestAction(r.id, "rejeter")}
                                        disabled={processingRequestId === r.id}
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 disabled:opacity-50"
                                      >
                                        Rejeter
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-[var(--color-fc-gray-mid)]">Traité</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Payments Table */}
            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] overflow-hidden ">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--color-fc-bg)] border-b border-[var(--color-fc-gray-light)] text-[var(--color-fc-gray-mid)] font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">N° Reçu</th>
                      <th className="py-3 px-4">Étudiant</th>
                      <th className="py-3 px-4">Formation</th>
                      <th className="py-3 px-4">Montant</th>
                      <th className="py-3 px-4">Moyen de paiement</th>
                      <th className="py-3 px-4">Enregistré par</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Statut</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                    {payments.map((p) => (
                      <tr key={p.id} className={`transition-colors ${p.status === "annule" ? "bg-rose-50/40 opacity-70" : "hover:bg-[var(--color-fc-bg)]/70"}`}>
                        <td className="py-3 px-4 font-mono font-bold text-[var(--color-fc-primary)]">
                          {p.receiptNumber}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[var(--color-fc-black)]">
                          {p.studentFirstName} {p.studentLastName} ({p.studentNumber})
                        </td>
                        <td className="py-3 px-4 text-[var(--color-fc-gray-mid)]">{p.formationTitle}</td>
                        <td className={`py-3 px-4 font-extrabold text-sm ${p.status === "annule" ? "text-rose-500 line-through" : "text-emerald-600"}`}>
                          {p.amount.toLocaleString("fr-FR")} FCFA
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-[var(--color-fc-bg)] text-[var(--color-fc-black)] font-medium text-[11px]">
                            {p.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[var(--color-fc-gray-mid)] text-[11px]">{p.recordedBy}</td>
                        <td className="py-3 px-4 text-[var(--color-fc-gray-mid)]">{p.paidAt}</td>
                        <td className="py-3 px-4">
                          {p.status === "annule" ? (
                            <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-bold text-[11px]">Annulé</span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[11px]">Validé</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {p.status !== "annule" && (
                              <Link
                                href={`/recu/${p.receiptNumber}?code=${encodeURIComponent(p.verificationCode || "")}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-fc-primary)] hover:underline"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Reçu</span>
                              </Link>
                            )}
                            {p.status === "valide" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openTransferModal(p)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-fc-primary)]/30 bg-[var(--color-fc-surface)] px-2 py-1 text-[11px] font-bold text-[var(--color-fc-primary)] hover:bg-blue-100"
                                >
                                  <Handshake className="w-3.5 h-3.5" />
                                  Transférer
                                </button>
                                <button
                                  type="button"
                                  disabled={busyPaymentId === p.id}
                                  onClick={() => void handleCancelPayment(p)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Annuler
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 25. TAB FORMATIONS & TARIFS */}
        {activeTab === "formations" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Gestion des Formations &amp; Tarifs</h2>
              <p className="text-xs text-[var(--color-fc-gray-mid)]">
                Consultez les 12 cursus officiels, leurs prix en FCFA et les frais d&apos;inscription.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {formations.map((f) => (
                <div
                  key={f.id}
                  className={`bg-white p-5 rounded-2xl border  space-y-3 ${
                    f.isActive === null || f.isActive === undefined || f.isActive === true
                      ? "border-[var(--color-fc-gray-light)]"
                      : "border-rose-200 bg-rose-50/40"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-[10px] uppercase font-bold text-[var(--color-fc-primary)] bg-[var(--color-fc-surface)] px-2 py-0.5 rounded">
                      {f.category}
                    </span>
                    <span className="flex items-center gap-2">
                      {f.isPopular ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-fc-surface)] text-[var(--color-fc-primary)]">
                          Populaire
                        </span>
                      ) : null}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          f.isActive === null || f.isActive === undefined || f.isActive === true
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {f.isActive === null || f.isActive === undefined || f.isActive === true ? "Actif" : "Inactif"}
                      </span>
                    </span>
                  </div>

                  {f.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.imageUrl} alt={`Couverture ${f.title}`} className="h-32 w-full rounded-xl object-cover border border-[var(--color-fc-gray-light)]" />
                  )}

                  <h3 className="text-base font-bold text-[var(--color-fc-black)] leading-snug">{f.title}</h3>
                  <div className="flex items-center gap-1 text-xs text-[var(--color-fc-gray-mid)]"><Clock className="h-3.5 w-3.5 shrink-0" />{f.duration} — {f.mode || "Présentiel & Hybride"}</div>

                  <div className="pt-2 border-t border-[var(--color-fc-gray-light)] flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-[var(--color-fc-gray-mid)] block">Frais totaux :</span>
                      <strong className="text-sm font-black text-[var(--color-fc-black)]">
                        {f.price.toLocaleString("fr-FR")} FCFA
                      </strong>
                      <span className="text-[10px] text-[var(--color-fc-gray-mid)] block">
                        + {f.registrationFee.toLocaleString("fr-FR")} FCFA dossier
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/formation/${f.slug}`}
                        className="text-xs font-bold text-[var(--color-fc-primary)] hover:underline"
                      >
                        Voir page →
                      </Link>
                      <button
                        onClick={() => openFormationEditor(f)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-fc-black)] bg-[var(--color-fc-bg)] hover:bg-[var(--color-fc-gray-light)] px-2 py-1 rounded-lg transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Modifier
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB BLOG & ACTUALITÉS */}
        {activeTab === "articles" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Blog &amp; Actualités</h2>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">
                  Rédigez, modifiez ou supprimez les articles publiés sur la page Actualités.
                </p>
              </div>
              <button
                onClick={() => openArticleEditor(null)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)]  flex items-center gap-2 self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Nouvel article</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] overflow-hidden ">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--color-fc-bg)] border-b border-[var(--color-fc-gray-light)] text-[var(--color-fc-gray-mid)] font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Titre</th>
                      <th className="py-3 px-4">Catégorie</th>
                      <th className="py-3 px-4">Auteur</th>
                      <th className="py-3 px-4">Temps de lecture</th>
                      <th className="py-3 px-4">Publié le</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                    {articles.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[var(--color-fc-gray-mid)]">
                          Aucun article publié pour le moment.
                        </td>
                      </tr>
                    )}
                    {articles.map((a) => (
                      <tr key={a.id} className="hover:bg-[var(--color-fc-bg)]/70 transition-colors align-top">
                        <td className="py-3 px-4 max-w-[320px]">
                          <strong className="text-[var(--color-fc-black)] block truncate">{a.title}</strong>
                          <span className="text-[10px] text-[var(--color-fc-gray-mid)] font-mono truncate block">
                            /actualites/{a.slug}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-[var(--color-fc-surface)] text-[var(--color-fc-primary)] font-bold text-[10px]">
                            {a.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[var(--color-fc-gray-mid)]">{a.author}</td>
                        <td className="py-3 px-4 text-[var(--color-fc-gray-mid)]">{a.readTime}</td>
                        <td className="py-3 px-4 text-[var(--color-fc-gray-mid)] whitespace-nowrap">{a.publishedAt}</td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/actualites/${a.slug}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-fc-primary)] hover:underline"
                            >
                              Voir
                            </Link>
                            <button
                              onClick={() => openArticleEditor(a)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-fc-black)] bg-[var(--color-fc-bg)] hover:bg-[var(--color-fc-gray-light)] px-2 py-1 rounded-lg transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Modifier
                            </button>
                            <button
                              onClick={() => handleDeleteArticle(a)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Supprimer
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB PROJETS ÉTUDIANTS */}
        {activeTab === "projects" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Projets soumis par les étudiants</h2>
                <p className="text-xs text-[var(--color-fc-gray-mid)]">
                  Les étudiants déposent leurs projets et médias depuis leur espace. Validez-les pour les publier dans la galerie publique et sur la page Entreprises.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setProjectEditorOpen(true);
                }}
                disabled={validatedStudents.length === 0}
                className="flex items-center gap-2 self-start rounded-xl bg-[var(--color-fc-deep)] px-5 py-2.5 text-xs font-bold text-white  hover:bg-[var(--color-fc-primary)] disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
              >
                <Plus className="h-4 w-4" />
                <span>Ajouter un projet</span>
              </button>
            </div>

            {validatedStudents.length === 0 && (
              <p className="rounded-xl border border-[var(--color-fc-primary)]/20 bg-[var(--color-fc-surface)] p-4 text-xs text-[var(--color-fc-black)]">
                Validez d’abord un dossier étudiant pour pouvoir lui associer un projet.
              </p>
            )}

            <div className="overflow-hidden rounded-2xl border border-[var(--color-fc-gray-light)] bg-white ">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] text-[11px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">
                    <tr>
                      <th className="px-4 py-3">Projet</th>
                      <th className="px-4 py-3">Étudiant</th>
                      <th className="px-4 py-3">Formation</th>
                      <th className="px-4 py-3">Statut</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                    {projects.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-[var(--color-fc-gray-mid)]">
                          Aucun projet soumis pour le moment.
                        </td>
                      </tr>
                    )}
                    {projects.map((project) => {
                      const status = project.status || "publie";
                      const statusBadge =
                        status === "publie"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : status === "rejete"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-amber-50 text-amber-800 border-amber-200";
                      const statusText =
                        status === "publie" ? "Publié" : status === "rejete" ? "Refusé" : "À valider";
                      return (
                      <tr key={project.id} className={`align-top hover:bg-[var(--color-fc-bg)]/70 ${status === "en_attente" ? "bg-amber-50/40" : ""}`}>
                        <td className="max-w-[320px] px-4 py-3">
                          <strong className="block truncate text-[var(--color-fc-black)]">{project.title}</strong>
                          <span className="block truncate text-[10px] text-[var(--color-fc-gray-mid)]">{project.tagline}</span>
                        </td>
                        <td className="px-4 py-3 text-[var(--color-fc-black)]">
                          {project.studentName || "Étudiant supprimé"}
                          {project.studentNumber && (
                            <span className="mt-1 block font-mono text-[10px] text-[var(--color-fc-gray-mid)]">
                              {project.studentNumber}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[var(--color-fc-gray-mid)]">{project.formationTitle}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-lg border px-2 py-1 text-[10px] font-bold ${statusBadge}`}>
                            {statusText}
                          </span>
                          {project.adminNote && (
                            <span className="mt-1 block max-w-[180px] text-[10px] text-rose-600">{project.adminNote}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {status !== "publie" && (
                              <button
                                type="button"
                                disabled={reviewingProjectId === project.id}
                                onClick={() => void handleReviewProject(project, "approve")}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Valider
                              </button>
                            )}
                            {status !== "rejete" && (
                              <button
                                type="button"
                                disabled={reviewingProjectId === project.id}
                                onClick={() => void handleReviewProject(project, "reject")}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                              >
                                <AlertCircle className="h-3.5 w-3.5" />
                                Refuser
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProject(project);
                                setProjectEditorOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-fc-gray-light)] bg-white px-2 py-1 text-xs font-bold text-[var(--color-fc-black)] hover:border-[var(--color-fc-primary)]/40"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Modifier
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(project)}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Supprimer
                            </button>
                          </div>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB DEMANDES DE MODIFICATION (étudiants) */}
        {activeTab === "changeRequests" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Demandes de modification des étudiants</h2>
              <p className="text-xs text-[var(--color-fc-gray-mid)]">
                Toute modification demandée par un étudiant après son inscription (nom, coordonnées, paiement…)
                doit être validée ici avant d&apos;être appliquée à son dossier.
              </p>
            </div>

            {changeRequests.length === 0 ? (
              <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-white p-10 text-center text-xs text-[var(--color-fc-gray-mid)]">
                Aucune demande de modification pour le moment.
              </div>
            ) : (
              <div className="space-y-4">
                {changeRequests.map((request) => {
                  let changes: Record<string, string> = {};
                  try { changes = JSON.parse(request.payload || "{}"); } catch { changes = {}; }
                  const fieldLabels: Record<string, string> = {
                    firstName: "Prénom",
                    lastName: "Nom",
                    phone: "Téléphone",
                    whatsapp: "WhatsApp",
                    email: "Email",
                    city: "Ville",
                    address: "Adresse",
                  };
                  const statusBadge =
                    request.status === "approuvee"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : request.status === "rejete"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-amber-50 text-amber-800 border-amber-200";
                  const statusText =
                    request.status === "approuvee" ? "Validée" : request.status === "rejete" ? "Refusée" : "En attente";
                  return (
                    <div
                      key={request.id}
                      className={`rounded-2xl border bg-white p-5 space-y-4 ${
                        request.status === "en_attente" ? "border-amber-200" : "border-[var(--color-fc-gray-light)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <strong className="text-sm text-[var(--color-fc-black)]">{request.studentName}</strong>
                          <span className="ml-2 font-mono text-[10px] text-[var(--color-fc-gray-mid)]">{request.studentNumber}</span>
                          <span className="mt-1 block text-[10px] text-[var(--color-fc-gray-mid)]">
                            Reçue le {new Date(request.createdAt).toLocaleString("fr-FR")}
                          </span>
                        </div>
                        <span className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${statusBadge}`}>{statusText}</span>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        {Object.entries(changes).map(([field, value]) => (
                          <div key={field} className="rounded-xl bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] p-2.5 text-xs">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">
                              {fieldLabels[field] || field}
                            </span>
                            <span className="font-semibold text-[var(--color-fc-black)] break-all">{value}</span>
                          </div>
                        ))}
                      </div>

                      {request.paymentNote && (
                        <div className="rounded-xl border border-[var(--color-fc-primary)]/20 bg-[var(--color-fc-surface)] p-3 text-xs text-[var(--color-fc-black)]">
                          <strong className="block text-[10px] uppercase tracking-wider text-[var(--color-fc-primary)]">Note liée au paiement</strong>
                          {request.paymentNote}
                        </div>
                      )}

                      {request.adminNote && (
                        <p className="text-[11px] font-semibold text-rose-700">Note de traitement : {request.adminNote}</p>
                      )}

                      {request.status === "en_attente" && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={reviewingChangeId === request.id}
                            onClick={() => void handleReviewChangeRequest(request, "approve")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Valider &amp; appliquer
                          </button>
                          <button
                            type="button"
                            disabled={reviewingChangeId === request.id}
                            onClick={() => void handleReviewChangeRequest(request, "reject")}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                          >
                            <AlertCircle className="h-3.5 w-3.5" />
                            Refuser
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB PARTENARIATS */}
        {activeTab === "partenariats" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Demandes de Partenariat Entreprises</h2>
              <p className="text-xs text-[var(--color-fc-gray-mid)]">
                Propositions de partenariat reçues depuis l&apos;espace entreprises : stages, recrutement, coaching, certification.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[var(--color-fc-gray-light)] overflow-hidden ">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--color-fc-bg)] border-b border-[var(--color-fc-gray-light)] text-[var(--color-fc-gray-mid)] font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Entreprise</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Type de partenariat</th>
                      <th className="py-3 px-4">Message</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                    {partnerships.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[var(--color-fc-gray-mid)]">
                          Aucune demande de partenariat pour le moment.
                        </td>
                      </tr>
                    )}
                    {partnerships.map((p) => (
                      <tr key={p.id} className="hover:bg-[var(--color-fc-bg)]/70 transition-colors align-top">
                        <td className="py-3 px-4">
                          <strong className="text-[var(--color-fc-black)] block">{p.companyName}</strong>
                          <span className="text-[10px] text-[var(--color-fc-gray-mid)]">N° {p.id}</span>
                        </td>
                        <td className="py-3 px-4 text-[var(--color-fc-gray-mid)]">
                          <div className="font-semibold text-[var(--color-fc-black)]">{p.contactName}</div>
                          <div className="text-[11px]">{p.email}</div>
                          <div className="text-[11px]">{p.phone}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-[var(--color-fc-surface)] text-[var(--color-fc-primary)] font-bold text-[10px]">
                            {p.partnershipType}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[var(--color-fc-gray-mid)] max-w-[260px]">
                          {p.message || <span className="text-white/60">—</span>}
                        </td>
                        <td className="py-3 px-4 text-[var(--color-fc-gray-mid)] whitespace-nowrap">
                          {new Date(p.createdAt).toLocaleDateString("fr-FR", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={p.status}
                            onChange={(e) => handlePartnerStatusChange(p.id, e.target.value)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                              p.status === "nouveau"
                                ? "bg-[var(--color-fc-surface)] text-[var(--color-fc-primary)] border-[var(--color-fc-primary)]/20"
                                : p.status === "contacte"
                                ? "bg-[var(--color-fc-surface)] text-blue-700 border-[var(--color-fc-primary)]/20"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            <option value="nouveau">Nouveau</option>
                            <option value="contacte">Contactée</option>
                            <option value="cloture">Clôturée</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 28. TAB ROLES ET ACCÈS */}
        {activeTab === "roles" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-white p-6 rounded-2xl border border-[var(--color-fc-gray-light)]  space-y-4">
              <h2 className="text-xl font-bold text-[var(--color-fc-black)]">Matrice des Rôles et Autorisations</h2>
              <p className="text-xs text-[var(--color-fc-gray-mid)]">
                Chaque profil administratif dispose de droits spécifiques pour garantir la sécurité et la traçabilité des opérations.
              </p>

              {/* Comptes du personnel : création réservée à l'administrateur principal */}
              <div className="space-y-4 rounded-2xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)]/60 p-5">
                <div>
                  <h3 className="text-sm font-black text-[var(--color-fc-black)]">Comptes du personnel</h3>
                  <p className="mt-1 text-xs leading-5 text-[var(--color-fc-gray-mid)]">
                    L&apos;administrateur principal peut créer un identifiant dédié pour son assistant
                    (Agent Administratif) ou un autre membre du personnel. La personne se connecte
                    ensuite sur cette console avec son email et son mot de passe personnels.
                  </p>
                </div>

                {!isSuperAdmin ? (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">
                    Seul l&apos;administrateur principal peut créer, modifier ou supprimer des comptes du personnel.
                  </p>
                ) : (
                  <>
                    <form onSubmit={handleCreateStaffAccount} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                      <div>
                        <label className="mb-1 block font-bold text-[var(--color-fc-black)]">Nom complet *</label>
                        <input type="text" required value={staffForm.name} onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))} placeholder="Ex : Aïcha Bello" className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-white p-2.5" />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[var(--color-fc-black)]">Email (identifiant de connexion) *</label>
                        <input type="email" required value={staffForm.email} onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))} placeholder="agent@futurcraft.bj" className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-white p-2.5" />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[var(--color-fc-black)]">Téléphone</label>
                        <input type="tel" value={staffForm.phone} onChange={(e) => setStaffForm((p) => ({ ...p, phone: e.target.value }))} placeholder="+229 …" className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-white p-2.5" />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[var(--color-fc-black)]">Rôle *</label>
                        <select value={staffForm.role} onChange={(e) => setStaffForm((p) => ({ ...p, role: e.target.value }))} className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-white p-2.5">
                          <option value="agent">Agent Administratif</option>
                          <option value="financier">Caissier / Financier</option>
                          <option value="admin">Administrateur</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[var(--color-fc-black)]">Mot de passe initial * (8 min.)</label>
                        <input type="password" required minLength={8} value={staffForm.password} onChange={(e) => setStaffForm((p) => ({ ...p, password: e.target.value }))} placeholder="••••••••" className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-white p-2.5" />
                      </div>
                      <div className="flex items-end">
                        <button type="submit" disabled={staffBusy} className="w-full rounded-xl bg-[var(--color-fc-deep)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)] disabled:opacity-50 sm:w-auto">
                          {staffBusy ? "Création..." : "Créer le compte"}
                        </button>
                      </div>
                    </form>

                    {staffAccountsLoaded && staffAccounts.length === 0 && (
                      <p className="text-xs italic text-[var(--color-fc-gray-mid)]">Aucun compte personnel créé pour le moment — seul l&apos;administrateur principal a accès à la console.</p>
                    )}
                    {staffAccounts.length > 0 && (
                      <div className="overflow-x-auto rounded-xl border border-[var(--color-fc-gray-light)] bg-white">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] text-[10px] font-bold uppercase tracking-wider text-[var(--color-fc-gray-mid)]">
                            <tr>
                              <th className="px-4 py-2.5">Personne</th>
                              <th className="px-4 py-2.5">Rôle</th>
                              <th className="px-4 py-2.5">Statut</th>
                              <th className="px-4 py-2.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                            {staffAccounts.map((a) => (
                              <tr key={a.id} className="hover:bg-[var(--color-fc-bg)]/60">
                                <td className="px-4 py-2.5">
                                  <strong className="block text-[var(--color-fc-black)]">{a.name}</strong>
                                  <span className="text-[11px] text-[var(--color-fc-gray-mid)]">{a.email}{a.phone ? ` — ${a.phone}` : ""}</span>
                                </td>
                                <td className="px-4 py-2.5 font-semibold text-[var(--color-fc-black)]">
                                  {a.role === "agent" ? "Agent Administratif" : a.role === "financier" ? "Caissier / Financier" : a.role === "admin" ? "Administrateur" : a.role}
                                </td>
                                <td className="px-4 py-2.5">
                                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${a.isActive ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"}`}>
                                    {a.isActive ? "Actif" : "Désactivé"}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1.5">
                                  <button
                                    type="button"
                                    disabled={staffBusy}
                                    onClick={() => void handleStaffPatch(a.id, { isActive: !a.isActive }, a.isActive ? "Compte désactivé : la personne ne peut plus se connecter." : "Compte réactivé.")}
                                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-50 ${a.isActive ? "bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100" : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"}`}
                                  >
                                    {a.isActive ? "Désactiver" : "Réactiver"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={staffBusy}
                                    onClick={() => {
                                      const next = window.prompt(`Nouveau mot de passe pour ${a.name} (8 caractères minimum) :`);
                                      if (next === null) return;
                                      if (next.length < 8) { alert("Mot de passe trop court (8 caractères minimum)."); return; }
                                      void handleStaffPatch(a.id, { password: next }, "Mot de passe réinitialisé.");
                                    }}
                                    className="rounded-lg bg-[var(--color-fc-bg)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--color-fc-black)] border border-[var(--color-fc-gray-light)] hover:border-[var(--color-fc-primary)]/40 disabled:opacity-50"
                                  >
                                    Réinitialiser le mot de passe
                                  </button>
                                  <button
                                    type="button"
                                    disabled={staffBusy}
                                    onClick={() => void handleDeleteStaffAccount(a)}
                                    className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                                  >
                                    Supprimer
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                <div className="space-y-3 rounded-2xl border border-[var(--color-fc-primary)]/15 bg-[var(--color-fc-primary)]/5 p-5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-fc-primary)] text-xs font-bold text-white">
                      SA
                    </span>
                    <div>
                      <h4 className="font-bold text-[var(--color-fc-black)] text-sm">Super Administrateur</h4>
                      <span className="text-[10px] font-semibold text-[var(--color-fc-primary)]">Direction Générale</span>
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[var(--color-fc-black)]">
                    <li>✓ Accès total à la plateforme</li>
                    <li>✓ Gestion financière et audits</li>
                    <li>✓ Modification des formations et tarifs</li>
                    <li>✓ Gestion des accès du personnel</li>
                  </ul>
                </div>

                <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                      CF
                    </span>
                    <div>
                      <h4 className="font-bold text-[var(--color-fc-black)] text-sm">Caissier / Financier</h4>
                      <span className="text-[10px] text-emerald-700 font-semibold">Service Comptabilité</span>
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[var(--color-fc-black)]">
                    <li>✓ Enregistrement des paiements physiques</li>
                    <li>✓ Génération immédiate des reçus certifiés</li>
                    <li>✓ Suivi des retards d&apos;échéances</li>
                    <li>✗ Modification des programmes de cours</li>
                  </ul>
                </div>

                <div className="p-5 rounded-2xl bg-[var(--color-fc-surface)]/60 border border-[var(--color-fc-primary)]/20 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-[var(--color-fc-deep)] text-white flex items-center justify-center font-bold text-xs">
                      AG
                    </span>
                    <div>
                      <h4 className="font-bold text-[var(--color-fc-black)] text-sm">Agent Administratif</h4>
                      <span className="text-[10px] text-blue-700 font-semibold">Service Scolarité</span>
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[var(--color-fc-black)]">
                    <li>✓ Enregistrement des candidats physiques</li>
                    <li>✓ Édition des attestations de scolarité</li>
                    <li>✓ Mise à jour des coordonnées des étudiants</li>
                    <li>✗ Modification des écritures comptables</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: FICHE ÉTUDIANT (VOIR) & HISTORIQUE DES PAIEMENTS */}
      {(studentDetailLoading || studentDetail) && (
        <div className="fixed inset-0 z-50 bg-[var(--color-fc-deep)]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="mobile-sheet max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-6 sm:p-8 space-y-5 animate-in zoom-in-95 duration-200 safe-bottom">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                {studentDetailMode === "historique" ? <History className="w-4 h-4 text-[var(--color-fc-primary)]" /> : <Eye className="w-4 h-4 text-[var(--color-fc-primary)]" />}
                <span>{studentDetailMode === "historique" ? "Historique des paiements" : "Fiche de l'étudiant"}</span>
              </h3>
              <button type="button" onClick={() => { setStudentDetail(null); setStudentDetailLoading(false); }} aria-label="Fermer" className="text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)] font-bold">
                ✕
              </button>
            </div>

            {studentDetailLoading || !studentDetail ? (
              <p className="py-10 text-center text-sm text-[var(--color-fc-gray-mid)]">Chargement de la fiche…</p>
            ) : (
              <>
                {(() => {
                  const st = studentDetail.student || {};
                  const formation = studentDetail.formation || {};
                  const listVal = (v: unknown) =>
                    Array.isArray(v) ? v.join(", ") : v === null || v === undefined || v === "" ? "—" : String(v);
                  const rows: Array<[string, unknown]> = [
                    ["Matricule", st.studentNumber],
                    ["Nom complet", `${st.firstName || ""} ${st.lastName || ""}`.trim()],
                    ["Genre", st.gender],
                    ["Date de naissance", st.birthDate],
                    ["Lieu de naissance", st.birthPlace],
                    ["Nationalité", st.nationality],
                    ["Pays de résidence", st.residenceCountry],
                    ["Ville", st.city],
                    ["Adresse", st.address],
                    ["Téléphone", st.phone],
                    ["WhatsApp", st.whatsapp],
                    ["Email", st.email],
                    ["Statut", st.status],
                    ["Formation", formation.title || st.customFormation],
                    ["Promotion", studentDetail.promotion?.name],
                    ["Date de rentrée souhaitée", st.formationStartDate],
                    ["Profil candidat", st.candidateStatus === "ancien" ? `Ancien étudiant (${st.previousYear || "année non précisée"})${st.previousStudentNumber ? ` — ancien matricule : ${st.previousStudentNumber}` : ""}` : "Nouveau candidat"],
                    ["Niveau d'études", st.studyLevel],
                    ["Diplôme précédent", st.previousDiploma],
                    ["Établissement précédent", st.previousSchool],
                    ["Filière précédente", st.studyField],
                    ["Expérience précédente", st.previousExperience],
                    ["Tuteur / parent", st.guardianName],
                    ["Lien du tuteur", st.guardianRelation],
                    ["Téléphone du tuteur", st.guardianPhone],
                    ["Email du tuteur", st.guardianEmail],
                    ["Statut professionnel", st.professionalStatus],
                    ["Visible sur la page Entreprises", st.profileVisible ? "Oui (profil activé)" : "Non (en attente d'activation admin)"],
                    ["Bourse déclarée", st.isScholarshipCandidate ? `Oui — ${listVal(st.scholarshipType)} (${listVal(st.scholarshipStatus)})` : null],
                    ["Date d'inscription", st.createdAt ? new Date(st.createdAt).toLocaleDateString("fr-FR") : null],
                  ];
                  const gallery: string[] = (() => {
                    try {
                      const p = st.galleryImages ? JSON.parse(st.galleryImages) : [];
                      return Array.isArray(p) ? p.map(String).filter(Boolean) : [];
                    } catch { return []; }
                  })();
                  const paymentsAsc = [...(studentDetail.payments || [])].sort(
                    (a: any, b: any) => new Date(a.createdAt || a.paidAt).getTime() - new Date(b.createdAt || b.paidAt).getTime()
                  );
                  const paidValide = paymentsAsc.filter((p: any) => p.status !== "annule" && p.status !== "rejete").reduce((acc: number, p: any) => acc + Number(p.amount || 0), 0);
                  const totalAmount = Number(st.totalAmount || 0);
                  const remaining = Math.max(0, totalAmount - paidValide);
                  let cumSel = 0;
                  return (
                    <div className="space-y-5">
                      {/* En-tête identité */}
                      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] p-4">
                        {st.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={st.avatarUrl} alt={st.firstName} className="h-16 w-16 rounded-full object-cover border-2 border-white" />
                        ) : (
                          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white border border-[var(--color-fc-gray-light)] font-display text-xl font-extrabold text-[var(--color-fc-primary)]">
                            {String(st.firstName || "?").charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-[200px] flex-1">
                          <p className="text-sm font-black text-[var(--color-fc-black)]">{st.firstName} {st.lastName}</p>
                          <p className="text-[11px] font-mono text-[var(--color-fc-gray-mid)]">{st.studentNumber} — {formation.title || st.customFormation || "Formation"}</p>
                          <div className="mt-1 flex items-center gap-1.5">
                            <span className="text-[10px] font-black uppercase text-amber-700">Évaluer</span>
                            <StarRatingInput
                              value={clampStarRating(st.starRating ?? 1)}
                              busy={busyStudentActionId === st.id}
                              onRate={(r) => void handleRateStudent({ id: st.id } as StudentItem, r)}
                            />
                            <span className="text-[11px] font-bold text-[var(--color-fc-gray-mid)]">{clampStarRating(st.starRating ?? 1)}/5 étoile(s)</span>
                          </div>
                        </div>
                        {st.cvUrl && (
                          <a href={st.cvUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-[var(--color-fc-gray-light)] bg-white px-3 py-1.5 text-[11px] font-bold text-[var(--color-fc-primary)] hover:border-[var(--color-fc-primary)]/40">
                            Voir le CV (PDF)
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={busyStudentActionId === st.id}
                          onClick={() => void handleToggleProfileVisible({ id: st.id, profileVisible: Boolean(st.profileVisible), status: st.status } as StudentItem)}
                          className={`rounded-lg px-3 py-1.5 text-[11px] font-bold disabled:opacity-50 ${st.profileVisible ? "bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100" : "bg-emerald-600 text-white hover:bg-emerald-700"}`}
                        >
                          {st.profileVisible ? "DÉSACTIVER PROFIL" : "ACTIVER PROFIL"}
                        </button>
                      </div>

                      {studentDetailMode === "voir" && (() => {
                        const comp = getProfileCompleteness(st);
                        return (
                          <div className="rounded-2xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)]/60 p-4 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h4 className="text-xs font-black uppercase tracking-wider text-[var(--color-fc-gray-mid)]">
                                Complétude du profil public — {comp.doneCount}/{comp.total} ({comp.percent}%)
                              </h4>
                              {!comp.isComplete && (
                                <button
                                  type="button"
                                  disabled={busyStudentActionId === st.id}
                                  onClick={() => void handleNotifyProfile({ id: st.id } as StudentItem)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                                >
                                  <Bell className="h-3.5 w-3.5" /> Relancer l&apos;étudiant
                                </button>
                              )}
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-white border border-[var(--color-fc-gray-light)]">
                              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${comp.percent}%` }} />
                            </div>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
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
                            <p className="text-[11px] text-[var(--color-fc-gray-mid)]">
                              {comp.isComplete
                                ? "Profil complet : prêt à être activé sur la page Entreprises."
                                : "Activez de préférence les profils complets ; relancez les étudiants incomplets pour accélérer la campagne profils complets."}
                            </p>
                          </div>
                        );
                      })()}

                      {studentDetailMode === "voir" ? (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                            {rows.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([label, value]) => (
                              <div key={label} className="flex items-baseline justify-between gap-3 border-b border-[var(--color-fc-gray-light)]/60 py-1.5">
                                <span className="font-bold text-[var(--color-fc-gray-mid)]">{label}</span>
                                <span className="text-right font-semibold text-[var(--color-fc-black)] break-all">{listVal(value)}</span>
                              </div>
                            ))}
                          </div>

                          {(gallery.length > 0 || st.practiceVideoUrl) && (
                            <div className="space-y-3">
                              <h4 className="text-xs font-black uppercase tracking-wider text-[var(--color-fc-gray-mid)]">À l&apos;œuvre (portfolio)</h4>
                              {gallery.length > 0 && (
                                <div className="grid grid-cols-3 gap-2">
                                  {gallery.map((url, i) => (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img key={i} src={url} alt={`Pratique (${i + 1})`} className="aspect-[4/3] w-full rounded-xl object-cover border border-[var(--color-fc-gray-light)]" />
                                  ))}
                                </div>
                              )}
                              {st.practiceVideoUrl && (
                                <video src={st.practiceVideoUrl} controls playsInline preload="metadata" className="max-h-64 w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-black" />
                              )}
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="grid grid-cols-3 gap-3 text-center">
                            <div className="rounded-xl bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] p-3">
                              <span className="block text-[10px] font-bold uppercase text-[var(--color-fc-gray-mid)]">Total à payer</span>
                              <strong className="text-sm font-black text-[var(--color-fc-black)]">{totalAmount.toLocaleString("fr-FR")} FCFA</strong>
                            </div>
                            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                              <span className="block text-[10px] font-bold uppercase text-emerald-700">Total payé</span>
                              <strong className="text-sm font-black text-emerald-700">{paidValide.toLocaleString("fr-FR")} FCFA</strong>
                            </div>
                            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3">
                              <span className="block text-[10px] font-bold uppercase text-rose-700">Reste à payer</span>
                              <strong className="text-sm font-black text-rose-700">{remaining.toLocaleString("fr-FR")} FCFA</strong>
                            </div>
                          </div>

                          {paymentsAsc.length === 0 ? (
                            <p className="py-6 text-center text-xs text-[var(--color-fc-gray-mid)]">Aucun versement enregistré pour cet étudiant.</p>
                          ) : (
                            <div className="overflow-x-auto rounded-xl border border-[var(--color-fc-gray-light)]">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-[var(--color-fc-bg)] border-b border-[var(--color-fc-gray-light)] text-[var(--color-fc-gray-mid)] font-bold uppercase tracking-wider text-[10px]">
                                  <tr>
                                    <th className="px-3 py-2">N°</th>
                                    <th className="px-3 py-2">Date</th>
                                    <th className="px-3 py-2">Reçu</th>
                                    <th className="px-3 py-2">Moyen / Réf.</th>
                                    <th className="px-3 py-2 text-right">Montant</th>
                                    <th className="px-3 py-2 text-right">Cumul payé</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--color-fc-gray-light)]">
                                  {paymentsAsc.map((p: any, i: number) => {
                                    const cancelled = p.status === "annule" || p.status === "rejete";
                                    if (!cancelled) cumSel += Number(p.amount || 0);
                                    return (
                                      <tr key={p.id} className={cancelled ? "bg-rose-50/50 text-rose-500" : ""}>
                                        <td className="px-3 py-2 font-mono">{i + 1}</td>
                                        <td className="px-3 py-2 whitespace-nowrap">{p.paidAt || (p.createdAt ? new Date(p.createdAt).toLocaleDateString("fr-FR") : "—")}</td>
                                        <td className="px-3 py-2 font-mono font-bold">{p.receiptNumber}{cancelled ? " (annulé)" : ""}</td>
                                        <td className="px-3 py-2">{p.paymentMethod}<span className="block font-mono text-[10px] text-[var(--color-fc-gray-mid)]">{p.transactionRef || ""}</span></td>
                                        <td className={`px-3 py-2 text-right font-extrabold ${cancelled ? "line-through" : "text-emerald-600"}`}>{Number(p.amount || 0).toLocaleString("fr-FR")} FCFA</td>
                                        <td className="px-3 py-2 text-right font-semibold">{cancelled ? "—" : `${cumSel.toLocaleString("fr-FR")} FCFA`}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                          <p className="text-[11px] leading-5 text-[var(--color-fc-gray-mid)]">
                            Solde restant : <strong className="text-rose-600">{remaining.toLocaleString("fr-FR")} FCFA</strong> sur un total de{" "}
                            <strong className="text-[var(--color-fc-black)]">{totalAmount.toLocaleString("fr-FR")} FCFA</strong> ({paidValide.toLocaleString("fr-FR")} FCFA encaissés en {paymentsAsc.filter((p: any) => p.status !== "annule" && p.status !== "rejete").length} versement(s) valide(s)).
                          </p>
                        </>
                      )}
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL: TRANSFÉRER UN PAIEMENT VERS UN AUTRE ÉTUDIANT */}
      {transferTarget && (
        <div className="fixed inset-0 z-50 bg-[var(--color-fc-deep)]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="mobile-sheet bg-white rounded-t-3xl sm:rounded-3xl border border-[var(--color-fc-gray-light)] max-w-md w-full p-6 sm:p-8 overflow-y-auto space-y-4 animate-in zoom-in-95 duration-200 safe-bottom">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                <Handshake className="w-4 h-4 text-[var(--color-fc-primary)]" />
                <span>Transférer le paiement</span>
              </h3>
              <button
                onClick={() => setTransferTarget(null)}
                aria-label="Fermer"
                className="text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-black)] font-bold"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl bg-[var(--color-fc-bg)] border border-[var(--color-fc-gray-light)] p-3 text-xs space-y-1">
              <p>
                <strong className="text-[var(--color-fc-black)]">{transferTarget.receiptNumber}</strong> —{" "}
                <span className="font-extrabold text-emerald-600">{transferTarget.amount.toLocaleString("fr-FR")} FCFA</span>
              </p>
              <p className="text-[var(--color-fc-gray-mid)]">
                Actuellement attribué à <strong className="text-[var(--color-fc-black)]">{transferTarget.studentFirstName} {transferTarget.studentLastName}</strong> ({transferTarget.studentNumber}).
                Les soldes des deux étudiants seront recalculés et les deux seront notifiés.
              </p>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[var(--color-fc-black)]">
                Rechercher l&apos;étudiant destinataire *
              </span>
              <input
                type="text"
                value={transferStudentQuery}
                onChange={(e) => setTransferStudentQuery(e.target.value)}
                placeholder="Nom ou matricule (ex. : Yacoub, FC-2026-0026)…"
                className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)]"
              />
            </label>

            {transferStudentQuery.trim() && (
              <div className="max-h-44 overflow-y-auto rounded-xl border border-[var(--color-fc-gray-light)] divide-y divide-[var(--color-fc-gray-light)]">
                {students
                  .filter((s) => {
                    const q = transferStudentQuery.trim().toLowerCase();
                    const haystack = `${s.firstName} ${s.lastName} ${s.studentNumber}`.toLowerCase();
                    return haystack.includes(q);
                  })
                  .slice(0, 8)
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setTransferStudentId(String(s.id))}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition-colors ${
                        transferStudentId === String(s.id)
                          ? "bg-[var(--color-fc-surface)] font-bold text-[var(--color-fc-primary)]"
                          : "hover:bg-[var(--color-fc-bg)]"
                      }`}
                    >
                      <span>
                        {s.firstName} {s.lastName}{" "}
                        <span className="font-mono text-[10px] text-[var(--color-fc-gray-mid)]">({s.studentNumber})</span>
                      </span>
                      <span className="text-[10px] text-[var(--color-fc-gray-mid)]">
                        reste {s.remainingAmount.toLocaleString("fr-FR")} F
                      </span>
                    </button>
                  ))}
                {students.filter((s) => {
                  const q = transferStudentQuery.trim().toLowerCase();
                  return `${s.firstName} ${s.lastName} ${s.studentNumber}`.toLowerCase().includes(q);
                }).length === 0 && (
                  <p className="px-3 py-2.5 text-[11px] text-[var(--color-fc-gray-mid)]">Aucun étudiant trouvé.</p>
                )}
              </div>
            )}

            {transferStudentId && (
              <p className="text-[11px] font-bold text-emerald-700">
                ✓ Destinataire sélectionné :{" "}
                {(() => {
                  const s = students.find((x) => String(x.id) === transferStudentId);
                  return s ? `${s.firstName} ${s.lastName} (${s.studentNumber})` : "";
                })()}
              </p>
            )}

            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[var(--color-fc-black)]">
                Motif du transfert (facultatif, tracé dans le registre)
              </span>
              <input
                type="text"
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                placeholder="Ex. : encaissement saisi sur le mauvais étudiant"
                className="w-full p-3 rounded-xl border border-[var(--color-fc-gray-light)]"
              />
            </label>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="rounded-xl border border-[var(--color-fc-gray-light)] px-4 py-2.5 text-xs font-bold text-[var(--color-fc-black)]"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={isTransferring || !transferStudentId}
                onClick={() => void handleTransferPayment()}
                className="rounded-xl bg-[var(--color-fc-deep)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)] disabled:opacity-50"
              >
                {isTransferring ? "Transfert en cours…" : "Transférer le paiement"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ENREGISTRER UN PAIEMENT PHYSIQUE (CAISSE) */}
      {showManualPaymentModal && (
        <div className="fixed inset-0 z-50 bg-[var(--color-fc-deep)]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[var(--color-fc-gray-light)] max-w-md w-full p-6 sm:p-8  space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <span>Encaisser un versement étudiant</span>
              </h3>
              <button
                onClick={() => setShowManualPaymentModal(false)}
                className="text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-gray-mid)] font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[var(--color-fc-black)] mb-1">Étudiant concerné *</label>
                <select
                  value={manualPayStudentId}
                  onChange={(e) => setManualPayStudentId(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)] bg-white"
                >
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.firstName} {st.lastName} ({st.studentNumber}) — Reste: {st.remainingAmount} FCFA
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[var(--color-fc-black)] mb-1">Montant encaissé (FCFA) *</label>
                <input
                  type="number"
                  value={manualPayAmount}
                  onChange={(e) => setManualPayAmount(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)] font-bold text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-[var(--color-fc-black)] mb-1">Mode de versement *</label>
                <select
                  value={manualPayMethod}
                  onChange={(e) => setManualPayMethod(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)] bg-white"
                >
                  <option value="Caisse / Espèces">Caisse / Espèces (Guichet)</option>
                  <option value="MTN Mobile Money">MTN Mobile Money (Direct marchand)</option>
                  <option value="Moov Money">Moov Money (Direct marchand)</option>
                  <option value="Virement Bancaire">Virement Bancaire / Dépôt guichet</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[var(--color-fc-black)] mb-1">Notes / Réf reçu physique</label>
                <input
                  type="text"
                  value={manualPayNotes}
                  onChange={(e) => setManualPayNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)]"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isRecordingPayment}
                  className="w-full py-3 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md transition-all disabled:opacity-50"
                >
                  {isRecordingPayment ? "Enregistrement..." : "Valider l&apos;encaissement et générer le reçu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOUVEL ÉTUDIANT MANUEL */}
      {showNewStudentModal && (
        <div className="fixed inset-0 z-50 bg-[var(--color-fc-deep)]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[var(--color-fc-gray-light)] max-w-lg w-full p-6 sm:p-8  space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--color-fc-primary)]" />
                <span>Inscrire un étudiant au guichet physique</span>
              </h3>
              <button
                onClick={() => setShowNewStudentModal(false)}
                className="text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-gray-mid)] font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateStudent} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Nom *</label>
                  <input
                    type="text"
                    required
                    value={newStudentForm.lastName}
                    onChange={(e) =>
                      setNewStudentForm((prev) => ({ ...prev, lastName: e.target.value.toUpperCase() }))
                    }
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={newStudentForm.firstName}
                    onChange={(e) =>
                      setNewStudentForm((prev) => ({ ...prev, firstName: e.target.value }))
                    }
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Téléphone *</label>
                  <input
                    type="text"
                    required
                    placeholder="+229 ..."
                    value={newStudentForm.phone}
                    onChange={(e) =>
                      setNewStudentForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={newStudentForm.email}
                    onChange={(e) =>
                      setNewStudentForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[var(--color-fc-black)] mb-1">Formation choisie *</label>
                <select
                  value={newStudentForm.formationId}
                  onChange={(e) =>
                    setNewStudentForm((prev) => ({ ...prev, formationId: Number(e.target.value) }))
                  }
                  className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white"
                >
                  {formations.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.title} ({f.price.toLocaleString("fr-FR")} FCFA)
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isCreatingStudent}
                  className="w-full py-3 rounded-xl text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)] shadow-md transition-all disabled:opacity-50"
                >
                  {isCreatingStudent ? "Création en cours..." : "Créer le dossier et générer le matricule FC-2025-..."}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CHANGER LE STATUT D&apos;UN ÉTUDIANT */}
      {selectedStudentForStatus && (
        <div className="fixed inset-0 z-50 bg-[var(--color-fc-deep)]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[var(--color-fc-gray-light)] max-w-sm w-full p-6  space-y-4 animate-in zoom-in-95 duration-200">
            <h3 className="text-base font-bold text-[var(--color-fc-black)]">
              Modifier le statut de {selectedStudentForStatus.firstName} {selectedStudentForStatus.lastName}
            </h3>

            <div className="space-y-2 text-xs">
              <label className="block font-semibold text-[var(--color-fc-gray-mid)]">Nouveau statut :</label>
              <select
                value={newStatusValue}
                onChange={(e) => setNewStatusValue(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)] bg-white font-medium"
              >
                <option value="preinscrit">Préinscrit (en attente de validation)</option>
                <option value="rejete">Rejeté</option>
                <option value="inscrit">Inscrit (validé)</option>
                <option value="actif">Étudiant actif</option>
                <option value="termine">Formation terminée</option>
                <option value="suspendu">Suspendu</option>
              </select>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                onClick={handleUpdateStatus}
                className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)]"
              >
                Mettre à jour
              </button>
              <button
                onClick={() => setSelectedStudentForStatus(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--color-fc-gray-mid)] bg-[var(--color-fc-bg)] hover:bg-[var(--color-fc-gray-light)]"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {validationTarget && (
        <div className="fixed inset-0 z-50 bg-[var(--color-fc-deep)]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[var(--color-fc-gray-light)] max-w-sm w-full p-6  space-y-4 animate-in zoom-in-95 duration-200">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${
              validationAction === "validate" ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-600"
            }`}>
              {validationAction === "validate" ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : (
                <AlertTriangle className="w-6 h-6" />
              )}
            </div>
            <h3 className="text-base font-bold text-[var(--color-fc-black)] text-center">
              {validationAction === "validate"
                ? `Valider ${validationTarget.firstName} ${validationTarget.lastName} ?`
                : `Rejeter le dossier de ${validationTarget.firstName} ${validationTarget.lastName} ?`}
            </h3>
            <p className="text-xs text-[var(--color-fc-gray-mid)] text-center leading-relaxed">
              {validationAction === "validate"
                ? "Le compte sera activé, une notification sera envoyée à l&apos;étudiant et son profil apparaîtra sur la page Entreprises."
                : "Le compte restera fermé et l&apos;étudiant sera notifié de la décision."}
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--color-fc-gray-mid)]">
                Note pour l&apos;étudiant {validationAction === "validate" ? "(optionnel)" : ""}
              </label>
              <textarea
                value={validationNote}
                onChange={(e) => setValidationNote(e.target.value)}
                rows={3}
                placeholder={validationAction === "reject" ? "Précisez la raison du rejet (ex : dossier incomplet)..." : "Ajoutez un message de bienvenue..."}
                className="w-full p-2.5 rounded-xl border border-[var(--color-fc-gray-light)] bg-white text-xs"
              />
            </div>

            <div className="pt-1 flex gap-2">
              <button
                onClick={handleConfirmValidation}
                disabled={validationBusy}
                className={`flex-1 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50 ${
                  validationAction === "validate" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {validationBusy ? "Traitement..." : validationAction === "validate" ? "Valider le compte" : "Rejeter le dossier"}
              </button>
              <button
                onClick={() => setValidationTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--color-fc-gray-mid)] bg-[var(--color-fc-bg)] hover:bg-[var(--color-fc-gray-light)]"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MODIFIER UNE FORMATION */}
      {editingFormation && (
        <div className="fixed inset-0 z-50 bg-[var(--color-fc-deep)]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[var(--color-fc-gray-light)] max-w-lg w-full p-6 sm:p-8  space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[var(--color-fc-primary)]" />
                <span>Modifier « {editingFormation.title} »</span>
              </h3>
              <button
                onClick={() => setEditingFormation(null)}
                className="text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-gray-mid)] font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveFormation} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Titre *</label>
                  <input
                    type="text"
                    required
                    value={formationForm.title}
                    onChange={(e) => setFormationForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Durée *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex : 9 mois"
                    value={formationForm.duration}
                    onChange={(e) => setFormationForm((p) => ({ ...p, duration: e.target.value }))}
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Prix total (FCFA) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={formationForm.price}
                    onChange={(e) => setFormationForm((p) => ({ ...p, price: Number(e.target.value) }))}
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Frais dossier (FCFA) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={formationForm.registrationFee}
                    onChange={(e) =>
                      setFormationForm((p) => ({ ...p, registrationFee: Number(e.target.value) }))
                    }
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Nb mensualités</label>
                  <input
                    type="number"
                    min={1}
                    value={formationForm.installmentsCount}
                    onChange={(e) =>
                      setFormationForm((p) => ({ ...p, installmentsCount: Number(e.target.value) }))
                    }
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Mode</label>
                  <select
                    value={formationForm.mode}
                    onChange={(e) => setFormationForm((p) => ({ ...p, mode: e.target.value }))}
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)] bg-white"
                  >
                    <option value="Présentiel & Hybride">Présentiel & Hybride</option>
                    <option value="En ligne">En ligne</option>
                    <option value="Présentiel">Présentiel</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[var(--color-fc-black)] mb-1">Campus</label>
                <input
                  type="text"
                  value={formationForm.campus}
                  onChange={(e) => setFormationForm((p) => ({ ...p, campus: e.target.value }))}
                  className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                />
              </div>

              <div className="space-y-2">
                <label className="block font-bold text-[var(--color-fc-black)]">Photo de couverture de la filière</label>
                {formationForm.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={formationForm.imageUrl} alt="Couverture de la formation" className="h-36 w-full rounded-xl border border-[var(--color-fc-gray-light)] object-cover" />
                ) : (
                  <div className="flex h-36 w-full items-center justify-center rounded-xl border border-dashed border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] text-[var(--color-fc-gray-mid)]">
                    Aucune photo de couverture
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="block">
                    <span className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--color-fc-surface)] px-3 py-2 text-[11px] font-bold text-[var(--color-fc-primary)] hover:bg-blue-100">
                      <Camera className="h-3.5 w-3.5" />
                      {formationImageBusy ? "Téléversement..." : "Téléverser une photo"}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/heic,image/heif"
                      className="hidden"
                      disabled={formationImageBusy}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleFormationImageUpload(f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <input
                    type="url"
                    placeholder="…ou URL de l'image (https://…)"
                    value={formationForm.imageUrl}
                    onChange={(e) => setFormationForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    className="min-w-[200px] flex-1 p-2 rounded-xl border border-[var(--color-fc-gray-light)] font-mono text-[11px]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--color-fc-black)]">
                  <input
                    type="checkbox"
                    checked={formationForm.isActive}
                    onChange={(e) => setFormationForm((p) => ({ ...p, isActive: e.target.checked }))}
                    className="w-4 h-4 rounded border-[var(--color-fc-gray-light)]"
                  />
                  Active
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--color-fc-black)]">
                  <input
                    type="checkbox"
                    checked={formationForm.isPopular}
                    onChange={(e) => setFormationForm((p) => ({ ...p, isPopular: e.target.checked }))}
                    className="w-4 h-4 rounded border-[var(--color-fc-gray-light)]"
                  />
                  Populaire
                </label>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  disabled={isSavingFormation}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)] disabled:opacity-50 transition-all"
                >
                  {isSavingFormation ? "Enregistrement…" : "Enregistrer les modifications"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingFormation(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[var(--color-fc-gray-mid)] bg-[var(--color-fc-bg)] hover:bg-[var(--color-fc-gray-light)]"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ÉDITEUR DE PROJET ÉTUDIANT (style portfolio Upwork) */}
      {projectEditorOpen && (
        <ProjectEditorModal
          students={validatedStudents.map((s) => ({
            id: s.id,
            firstName: s.firstName,
            lastName: s.lastName,
            studentNumber: s.studentNumber,
            formationTitle: formationsList.find((f) => f.id === s.formationId)?.title,
          }))}
          project={editingProject}
          onClose={() => { setProjectEditorOpen(false); setEditingProject(null); }}
          onSaved={handleProjectSaved}
        />
      )}

      {/* MODAL: CRÉER / MODIFIER UN ARTICLE */}
      {articleModalOpen && (
        <div className="fixed inset-0 z-50 bg-[var(--color-fc-deep)]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[var(--color-fc-gray-light)] max-w-2xl w-full p-6 sm:p-8  space-y-5 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--color-fc-black)] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[var(--color-fc-primary)]" />
                <span>{editingArticle ? "Modifier l&apos;article" : "Nouvel article de blog"}</span>
              </h3>
              <button
                onClick={() => setArticleModalOpen(false)}
                className="text-[var(--color-fc-gray-mid)] hover:text-[var(--color-fc-gray-mid)] font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveArticle} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Titre *</label>
                  <input
                    type="text"
                    required
                    value={articleForm.title}
                    onChange={(e) => setArticleForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Slug (URL)</label>
                  <input
                    type="text"
                    placeholder="auto-généré depuis le titre si vide"
                    value={articleForm.slug}
                    onChange={(e) => setArticleForm((p) => ({ ...p, slug: e.target.value }))}
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Catégorie *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex : Événements"
                    value={articleForm.category}
                    onChange={(e) => setArticleForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[var(--color-fc-black)] mb-1">Extrait court *</label>
                <textarea
                  required
                  rows={2}
                  value={articleForm.excerpt}
                  onChange={(e) => setArticleForm((p) => ({ ...p, excerpt: e.target.value }))}
                  className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)] resize-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[var(--color-fc-black)] mb-1">Contenu complet (HTML/markdown libre) *</label>
                <textarea
                  required
                  rows={6}
                  value={articleForm.content}
                  onChange={(e) => setArticleForm((p) => ({ ...p, content: e.target.value }))}
                  className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)] resize-y font-mono text-[11px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[var(--color-fc-black)] mb-1">URL image de couverture *</label>
                <input
                  type="url"
                  required
                  placeholder="https://images.pexels.com/..."
                  value={articleForm.coverImage}
                  onChange={(e) => setArticleForm((p) => ({ ...p, coverImage: e.target.value }))}
                  className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)] font-mono text-[11px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Auteur</label>
                  <input
                    type="text"
                    value={articleForm.author}
                    onChange={(e) => setArticleForm((p) => ({ ...p, author: e.target.value }))}
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--color-fc-black)] mb-1">Temps de lecture</label>
                  <input
                    type="text"
                    value={articleForm.readTime}
                    onChange={(e) => setArticleForm((p) => ({ ...p, readTime: e.target.value }))}
                    className="w-full p-2 rounded-xl border border-[var(--color-fc-gray-light)]"
                  />
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-[var(--color-fc-deep)] hover:bg-[var(--color-fc-primary)] transition-all"
                >
                  {editingArticle ? "Enregistrer les modifications" : "Publier l&apos;article"}
                </button>
                <button
                  type="button"
                  onClick={() => setArticleModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[var(--color-fc-gray-mid)] bg-[var(--color-fc-bg)] hover:bg-[var(--color-fc-gray-light)]"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reductionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setReductionTarget(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[var(--color-fc-black)]">Appliquer {BOURSE_POUR_ELLES_LABEL}</h3>
            <p className="mt-1 text-xs text-[var(--color-fc-gray-mid)]">
              {reductionTarget.firstName} {reductionTarget.lastName} — {reductionTarget.formationTitle || "—"} • Total :{" "}
              {(reductionTarget.totalAmount || 0).toLocaleString("fr-FR")} FCFA • Payé :{" "}
              {(reductionTarget.paidAmount || 0).toLocaleString("fr-FR")} FCFA • Reste :{" "}
              {(reductionTarget.remainingAmount || 0).toLocaleString("fr-FR")} FCFA
            </p>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">
                {BOURSE_POUR_ELLES_LABEL} — Montant à payer par l&apos;étudiant (FCFA) *
              </span>
              <input
                type="number"
                min={1}
                value={reductionPayable}
                onChange={(e) => setReductionPayable(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]"
              />
              <span className="mt-2 block text-[11px] leading-5 text-[var(--color-fc-gray-mid)]">
                Montant à payer : <strong>{(Number(reductionPayable) || 0).toLocaleString("fr-FR")} FCFA</strong>, quelle que soit la formation.{" "}
                Montant couvert :{" "}
                <strong>
                  {Math.max(0, (reductionTarget.totalAmount || 0) - (Number(reductionPayable) || 0)).toLocaleString("fr-FR")} FCFA
                </strong>{" "}
                • Nouveau solde :{" "}
                <strong>
                  {Math.max(0, (Number(reductionPayable) || 0) - (reductionTarget.paidAmount || 0)).toLocaleString("fr-FR")} FCFA
                </strong>
              </span>
            </label>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Note pour l&apos;étudiant (optionnel)</span>
              <textarea
                rows={3}
                value={reductionNote}
                onChange={(e) => setReductionNote(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]"
              />
            </label>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                onClick={() => setReductionTarget(null)}
                className="rounded-xl border border-[var(--color-fc-gray-light)] px-4 py-2.5 text-xs font-bold text-[var(--color-fc-black)]"
              >
                Annuler
              </button>
              <button
                onClick={() => void handleApplyReduction()}
                disabled={reductionBusy}
                className="rounded-xl bg-[var(--color-fc-deep)] px-5 py-2.5 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)] disabled:opacity-60"
              >
                {reductionBusy ? "Traitement..." : "Appliquer la réduction"}
              </button>
            </div>
          </div>
        </div>
      )}

      {startDateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setStartDateTarget(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[var(--color-fc-black)]">Modifier la date de rentrée</h3>
            <p className="mt-1 text-xs text-[var(--color-fc-gray-mid)]">
              {startDateTarget.firstName} {startDateTarget.lastName}
            </p>
            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Date de début de formation</span>
              <input
                type="date"
                value={startDateValue}
                onChange={(e) => setStartDateValue(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]"
              />
              <span className="mt-2 block text-[11px] text-[var(--color-fc-gray-mid)]">
                Laissez vide pour utiliser la rentrée officielle. Utile pour les formations courtes (≤ 3 mois) débutant hors calendrier.
              </span>
            </label>
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                onClick={() => setStartDateTarget(null)}
                className="rounded-xl border border-[var(--color-fc-gray-light)] px-4 py-2.5 text-xs font-bold text-[var(--color-fc-black)]"
              >
                Annuler
              </button>
              <button
                onClick={() => void handleSaveStartDate()}
                disabled={startDateBusy}
                className="rounded-xl bg-[var(--color-fc-deep)] px-5 py-2.5 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)] disabled:opacity-60"
              >
                {startDateBusy ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setEditingStudent(null)}>
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[var(--color-fc-black)]">
              Modifier le profil — {editingStudent.firstName} {editingStudent.lastName}
            </h3>
            <p className="mt-1 text-xs text-[var(--color-fc-gray-mid)]">
              Matricule {editingStudent.studentNumber}. Vous pouvez corriger la filière d&apos;inscription, la photo ou le CV en cas d&apos;erreur.
            </p>

            {/* Photo & CV de l'étudiant */}
            <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] p-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[var(--color-fc-primary)]/30 bg-white">
                {editingStudent.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={editingStudent.avatarUrl} alt="Photo étudiant" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-[var(--color-fc-gray-mid)]">
                    {editingStudent.firstName.slice(0, 1)}{editingStudent.lastName.slice(0, 1)}
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-1.5 text-xs">
                <span className="block font-bold text-[var(--color-fc-black)]">Photo & CV de l&apos;étudiant</span>
                <div className="flex flex-wrap gap-2">
                  <label className="cursor-pointer rounded-lg bg-[var(--color-fc-surface)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--color-fc-primary)] hover:bg-blue-100">
                    {editUploadBusy ? "Envoi..." : editingStudent.avatarUrl ? "Remplacer la photo" : "Importer une photo"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/heic,image/heif"
                      className="hidden"
                      disabled={editUploadBusy}
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleAdminStudentFileUpload("avatar", f); e.target.value = ""; }}
                    />
                  </label>
                  <label className="cursor-pointer rounded-lg bg-[var(--color-fc-surface)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--color-fc-primary)] hover:bg-blue-100">
                    {editUploadBusy ? "Envoi..." : editingStudent.cvUrl ? "Remplacer le CV" : "Importer un CV (PDF)"}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      disabled={editUploadBusy}
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleAdminStudentFileUpload("cv", f); e.target.value = ""; }}
                    />
                  </label>
                  {editingStudent.cvUrl && (
                    <a href={editingStudent.cvUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-[var(--color-fc-gray-light)] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[var(--color-fc-black)] hover:border-[var(--color-fc-primary)]/40">
                      Voir le CV
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Prénom</span>
                <input type="text" value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Nom</span>
                <input type="text" value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Email</span>
                <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Téléphone</span>
                <input type="text" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Ville</span>
                <input type="text" value={editForm.city} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Filière d&apos;inscription *</span>
                <select value={editForm.formationId} onChange={(e) => setEditForm({ ...editForm, formationId: Number(e.target.value) })} className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]">
                  {formationsList.map((f) => (
                    <option key={f.id} value={f.id}>{f.title} — {f.duration}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Statut</span>
                <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]">
                  {["preinscrit", "inscrit", "actif", "termine", "suspendu", "alumni", "rejete"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Date de début (optionnel)</span>
                <input type="date" value={editForm.formationStartDate} onChange={(e) => setEditForm({ ...editForm, formationStartDate: e.target.value })} className="w-full rounded-xl border border-[var(--color-fc-gray-light)] bg-[var(--color-fc-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-fc-primary)]" />
              </label>
            </div>
            <p className="mt-4 text-[11px] leading-5 text-[var(--color-fc-gray-mid)]">
              La filière est modifiable en cas d&apos;erreur à l&apos;inscription. Les montants et échéanciers existants ne sont pas recalculés automatiquement.
            </p>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button onClick={() => setEditingStudent(null)} className="rounded-xl border border-[var(--color-fc-gray-light)] px-4 py-2.5 text-xs font-bold text-[var(--color-fc-black)]">Annuler</button>
              <button onClick={() => void handleSaveStudent()} disabled={editBusy} className="rounded-xl bg-[var(--color-fc-deep)] px-5 py-2.5 text-xs font-bold text-white hover:bg-[var(--color-fc-primary)] disabled:opacity-60">
                {editBusy ? "Enregistrement..." : "Enregistrer les modifications"}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setDeleteTarget(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-rose-700">Supprimer définitivement ce profil ?</h3>
            <p className="mt-1 text-xs leading-6 text-[var(--color-fc-gray-mid)]">
              {deleteTarget.firstName} {deleteTarget.lastName} ({deleteTarget.studentNumber}). Cette action est irréversible : le profil, ses paiements, reçus, échéanciers et notifications seront supprimés.
            </p>
            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-bold text-[var(--color-fc-black)]">Tapez SUPPRIMER pour confirmer</span>
              <input type="text" value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} placeholder="SUPPRIMER" className="w-full rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold outline-none focus:border-rose-400" />
            </label>
            <div className="mt-5 flex items-center justify-end gap-3">
              <button onClick={() => setDeleteTarget(null)} className="rounded-xl border border-[var(--color-fc-gray-light)] px-4 py-2.5 text-xs font-bold text-[var(--color-fc-black)]">Annuler</button>
              <button onClick={() => void handleDeleteStudent()} disabled={deleteBusy} className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60">
                {deleteBusy ? "Suppression..." : "Supprimer définitivement"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}


