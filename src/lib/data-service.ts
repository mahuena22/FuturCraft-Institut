import { db } from "@/db";
import {
  formations,
  promotions,
  students,
  paymentSchedules,
  payments,
  receipts,
  notifications,
  studentProjects,
  companyOffers,
  partnershipRequests,
  events,
  blogArticles,
  paymentRequests,
  studentChangeRequests,
} from "@/db/schema";
import { ensureDatabaseSeeded } from "@/db/ensure-seed";
import { and, desc, eq, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { randomBytes } from "crypto";
import { sendValidationEmail, sendScholarshipDeclaredEmail, sendScholarshipValidatedEmail } from "@/lib/email";
import {
  computeFixedScholarship,
  buildInstallments,
  BOURSE_POUR_ELLES_PAYABLE,
  BOURSE_POUR_ELLES_LABEL,
  isBoursePourEllesEligible,
  boursePourEllesEligibleLabels,
} from "@/lib/scholarship-math";

export async function getFormations() {
  await ensureDatabaseSeeded();
  return await db.select().from(formations).orderBy(desc(formations.isPopular));
}

function normalizePhone(p: string | null | undefined): string {
  // Strip all non-digits, then keep the last 8 digits (Benin local number length)
  const digits = (p || "").replace(/\D/g, "");
  return digits.slice(-8);
}

export async function findStudentByCredentials(studentNumber: string, phone: string) {
  await ensureDatabaseSeeded();
  const [row] = await db
    .select()
    .from(students)
    .where(eq(students.studentNumber, String(studentNumber).trim()))
    .limit(1);
  if (!row) return null;
  const matches =
    normalizePhone(phone) === normalizePhone(row.phone) ||
    (row.whatsapp !== null && normalizePhone(phone) === normalizePhone(row.whatsapp));
  return matches ? row : null;
}

export async function getFormationBySlug(slug: string) {
  await ensureDatabaseSeeded();
  const rows = await db.select().from(formations).where(eq(formations.slug, slug));
  return rows[0] || null;
}

export async function getPromotions(formationId?: number) {
  await ensureDatabaseSeeded();
  if (formationId) {
    return await db.select().from(promotions).where(eq(promotions.formationId, formationId));
  }
  return await db.select().from(promotions);
}

export async function getOpenPromotionsByFormation() {
  await ensureDatabaseSeeded();
  const rows = await db.select().from(promotions).where(inArray(promotions.status, ["ouverte", "en_cours"]));
  return rows.reduce<Record<number, typeof rows>>((acc, p) => {
    (acc[p.formationId] ||= []).push(p);
    return acc;
  }, {});
}

export async function getAllStudents() {
  await ensureDatabaseSeeded();
  return await db.select().from(students).orderBy(desc(students.createdAt));
}

export async function getStudentById(id: number) {
  await ensureDatabaseSeeded();
  const studentRows = await db.select().from(students).where(eq(students.id, id));
  if (!studentRows.length) return null;
  const student = studentRows[0];

  const formationRows = await db.select().from(formations).where(eq(formations.id, student.formationId));
  const promotionRows = student.promotionId
    ? await db.select().from(promotions).where(eq(promotions.id, student.promotionId))
    : [];
  const schedules = await db
    .select()
    .from(paymentSchedules)
    .where(eq(paymentSchedules.studentId, student.id));
  const studentPayments = await db
    .select()
    .from(payments)
    .where(eq(payments.studentId, student.id))
    .orderBy(desc(payments.createdAt));
  const studentReceipts = await db
    .select()
    .from(receipts)
    .where(eq(receipts.studentId, student.id))
    .orderBy(desc(receipts.createdAt));
  const studentNotifs = await db
    .select()
    .from(notifications)
    .where(eq(notifications.studentId, student.id))
    .orderBy(desc(notifications.createdAt));
  const paymentRequestsList = await db
    .select()
    .from(paymentRequests)
    .where(eq(paymentRequests.studentId, student.id))
    .orderBy(desc(paymentRequests.createdAt));

  return {
    student,
    formation: formationRows[0] || null,
    promotion: promotionRows[0] || null,
    schedules,
    payments: studentPayments,
    receipts: studentReceipts,
    notifications: studentNotifs,
    paymentRequests: paymentRequestsList,
  };
}

export async function getStudentByNumber(studentNumber: string) {
  await ensureDatabaseSeeded();
  const rows = await db.select().from(students).where(eq(students.studentNumber, studentNumber));
  if (!rows.length) return null;
  return await getStudentById(rows[0].id);
}

export async function createStudentWithPlan(data: {
  firstName: string;
  lastName: string;
  gender: string;
  email: string;
  phone: string;
  whatsapp?: string;
  city?: string;
  formationId: number;
  promotionId?: number;
  previousDiploma?: string;
  studyLevel?: string;
  previousSchool?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianRelation?: string;
  residenceCountry?: string;
  isScholarshipCandidate?: boolean;
  formationStartDate?: string;
  candidateStatus?: string;
  previousYear?: string;
  previousStudentNumber?: string;
}) {
  await ensureDatabaseSeeded();

  const [formation] = await db.select().from(formations).where(eq(formations.id, data.formationId));
  if (!formation) throw new Error("Formation introuvable");

  const countStudents = await db.select({ maxId: sql<number>`coalesce(max(${students.id}), 0)` }).from(students);
  const nextNum = String(countStudents[0].maxId + 1).padStart(4, "0");
  const studentNumber = `FC-2026-${nextNum}`;

  const total = formation.price + (formation.registrationFee || 0);

  const [newStudent] = await db
    .insert(students)
    .values({
      studentNumber,
      firstName: data.firstName,
      lastName: data.lastName,
      gender: data.gender || "M",
      email: data.email,
      phone: data.phone,
      whatsapp: data.whatsapp || data.phone,
      city: data.city || "Cotonou",
      formationId: data.formationId,
      promotionId: data.promotionId || null,
      previousDiploma: data.previousDiploma || "BAC",
      studyLevel: data.studyLevel || "BAC",
      previousSchool: data.previousSchool || "",
      guardianName: data.guardianName || "",
      guardianPhone: data.guardianPhone || "",
      guardianRelation: data.guardianRelation || "",
      residenceCountry: data.residenceCountry || "Bénin",
      status: "preinscrit",
      starRating: 1, // chaque nouvel inscrit démarre avec 1 étoile
      totalAmount: total,
      paidAmount: 0,
      remainingAmount: total,
      isScholarshipCandidate: Boolean(data.isScholarshipCandidate),
      formationStartDate: data.formationStartDate ? String(data.formationStartDate).trim() : null,
      candidateStatus: data.candidateStatus === "ancien" ? "ancien" : "nouveau",
      previousYear: data.candidateStatus === "ancien" && data.previousYear ? String(data.previousYear).trim() : null,
      previousStudentNumber:
        data.candidateStatus === "ancien" && data.previousStudentNumber
          ? String(data.previousStudentNumber).trim()
          : null,
    })
    .returning();

  // Create default payment schedule: Frais de dossier + mensualités (dossier ajouté au prix)
  const regFee = formation.registrationFee || 0;
  const tuition = formation.price;
  const installmentsCount = formation.installmentsCount || 4;
  const installmentAmount = Math.round(tuition / installmentsCount);

  // Frais de dossier
  if (regFee > 0) {
    await db.insert(paymentSchedules).values({
      studentId: newStudent.id,
      title: "Frais d'inscription & validation de dossier",
      amount: regFee,
      dueDate: "À régler sous 7 jours",
      status: "en_attente",
    });
  }

  // Installments
  for (let i = 1; i <= installmentsCount; i++) {
    const isLast = i === installmentsCount;
    const amount = isLast
      ? tuition - installmentAmount * (installmentsCount - 1)
      : installmentAmount;
    await db.insert(paymentSchedules).values({
      studentId: newStudent.id,
      title: `Mensualité ${i} — Formation ${formation.title.slice(0, 20)}...`,
      amount,
      dueDate: `Mois ${i} de formation`,
      status: "en_attente",
    });
  }

  // Welcome notification
  await db.insert(notifications).values({
    studentId: newStudent.id,
    title: "Inscription enregistrée 🎓",
    message: `Votre préinscription sous le numéro ${studentNumber} a été enregistrée avec succès. Votre dossier est en attente de validation par l'administration. Vous serez notifié dès que votre compte sera activé.`,
    type: "admission",
  });

  return newStudent;
}

export async function validateStudent(id: number, adminName?: string, note?: string) {
  await ensureDatabaseSeeded();
  const [student] = await db.select().from(students).where(eq(students.id, id));
  if (!student) throw new Error("Étudiant introuvable");
  if (student.status === "rejete") throw new Error("Cet étudiant a déjà été rejeté. Modifiez d'abord son statut.");

  const [updated] = await db
    .update(students)
    .set({
      status: "inscrit",
      // La validation du dossier n'affiche PAS le profil sur la page Entreprises :
      // l'admin l'active manuellement via le bouton « Activer profil ».
      profileVisible: false,
      validationNote: note || null,
      validatedBy: adminName || null,
      validatedAt: new Date(),
    })
    .where(eq(students.id, id))
    .returning();

  await db.insert(notifications).values({
    studentId: id,
    title: "Compte activé 🎉",
    message: `Félicitations ${student.firstName} ! Votre dossier a été validé par l'administration. Vous pouvez maintenant vous connecter à votre espace étudiant et finaliser vos frais d'inscription.`,
    type: "admission",
  });

  const [formation] = await db.select().from(formations).where(eq(formations.id, student.formationId));
  void sendValidationEmail({
    studentNumber: student.studentNumber,
    firstName: student.firstName,
    lastName: student.lastName,
    email: student.email,
    formationTitle: formation?.title,
    status: "validate",
    note: note || undefined,
  });

  return updated;
}

export async function rejectStudent(id: number, adminName?: string, note?: string) {
  await ensureDatabaseSeeded();
  const [student] = await db.select().from(students).where(eq(students.id, id));
  if (!student) throw new Error("Étudiant introuvable");

  const [updated] = await db
    .update(students)
    .set({
      status: "rejete",
      profileVisible: false,
      validationNote: note || null,
      validatedBy: adminName || null,
      validatedAt: new Date(),
    })
    .where(eq(students.id, id))
    .returning();

  await db.insert(notifications).values({
    studentId: id,
    title: "Dossier non retenu",
    message: note
      ? `Bonjour ${student.firstName}, votre dossier n'a pas été validé. Raison : ${note}.`
      : `Bonjour ${student.firstName}, votre dossier n'a pas été validé par l'administration. Veuillez nous contacter pour plus d'informations.`,
    type: "admission",
  });

  void sendValidationEmail({
    studentNumber: student.studentNumber,
    firstName: student.firstName,
    lastName: student.lastName,
    email: student.email,
    status: "reject",
    note: note || undefined,
  });

  return updated;
}

// ===== SCHOLARSHIPS (Bourses) =====

export async function declareScholarship(data: {
  studentId: number;
  scholarshipType: string;
  scholarshipProvider?: string;
  justificationUrl?: string | null;
}) {
  const [student] = await db.select().from(students).where(eq(students.id, data.studentId));
  if (!student) throw new Error("Étudiant introuvable");
  if (student.scholarshipStatus === "valide") throw new Error("Votre bourse a déjà été validée");
  if (student.scholarshipStatus === "declared") throw new Error("Votre déclaration de bourse est déjà en attente de confirmation");
  if (!["inscrit", "actif"].includes(student.status)) {
    throw new Error("Votre compte doit être validé par l'administration avant de déclarer une bourse");
  }
  const [studentFormation] = await db.select().from(formations).where(eq(formations.id, student.formationId));
  if (!isBoursePourEllesEligible(studentFormation?.slug)) {
    throw new Error(
      `La ${BOURSE_POUR_ELLES_LABEL} n'est éligible que pour les formations suivantes : ${boursePourEllesEligibleLabels()}.`
    );
  }

  const [updated] = await db
    .update(students)
    .set({
      isScholarshipCandidate: true,
      scholarshipStatus: "declared",
      scholarshipType: data.scholarshipType,
      scholarshipProvider: data.scholarshipProvider || null,
      scholarshipJustificationUrl: data.justificationUrl || null,
      scholarshipDeclaredAt: new Date(),
      scholarshipPercent: null,
      scholarshipValidatedBy: null,
      scholarshipValidatedAt: null,
      scholarshipAdminNote: null,
    })
    .where(eq(students.id, data.studentId))
    .returning();

  await db.insert(notifications).values({
    studentId: data.studentId,
    title: "Déclaration de bourse envoyée 📋",
    message: "Votre déclaration de bourse a été transmise à l'administration. Vous serez notifié(e) après vérification.",
    type: "admission",
  });

  void sendScholarshipDeclaredEmail({
    firstName: updated.firstName,
    lastName: updated.lastName,
    studentNumber: updated.studentNumber,
    scholarshipType: updated.scholarshipType || "",
    scholarshipProvider: updated.scholarshipProvider || undefined,
    hasJustification: Boolean(updated.scholarshipJustificationUrl),
  });

  return updated;
}

export async function refuseScholarship(data: {
  studentId: number;
  adminName: string;
  adminNote?: string;
}) {
  const [student] = await db.select().from(students).where(eq(students.id, data.studentId));
  if (!student) throw new Error("Étudiant introuvable");
  if (student.scholarshipStatus !== "declared") throw new Error("Aucune déclaration de bourse en attente pour cet étudiant");

  const [updated] = await db
    .update(students)
    .set({
      scholarshipStatus: "refuse",
      scholarshipValidatedBy: data.adminName,
      scholarshipValidatedAt: new Date(),
      scholarshipAdminNote: data.adminNote || null,
    })
    .where(eq(students.id, data.studentId))
    .returning();

  await db.insert(notifications).values({
    studentId: data.studentId,
    title: "Déclaration de bourse non retenue",
    message: data.adminNote
      ? `Votre déclaration de bourse n'a pas été retenue. Motif : ${data.adminNote}`
      : "Votre déclaration de bourse n'a pas été retenue. Contactez l'administration pour plus d'informations.",
    type: "admission",
  });

  void sendScholarshipValidatedEmail({
    firstName: updated.firstName,
    lastName: updated.lastName,
    email: updated.email,
    studentNumber: updated.studentNumber,
    percent: 0,
    amountCovered: 0,
    newRemaining: updated.remainingAmount,
    refused: true,
    note: data.adminNote,
  });

  return updated;
}

export async function validateScholarship(data: {
  studentId: number;
  adminName: string;
  payableAmount?: number;
  adminNote?: string;
}) {
  const [student] = await db.select().from(students).where(eq(students.id, data.studentId));
  if (!student) throw new Error("Étudiant introuvable");
  if (student.scholarshipStatus !== "declared") throw new Error("Aucune déclaration de bourse en attente pour cet étudiant");
  const [eligibilityFormation] = await db.select().from(formations).where(eq(formations.id, student.formationId));
  if (!isBoursePourEllesEligible(eligibilityFormation?.slug)) {
    throw new Error(
      `La ${BOURSE_POUR_ELLES_LABEL} n'est éligible que pour : ${boursePourEllesEligibleLabels()}.`
    );
  }

  const payable = Number.isFinite(data.payableAmount) && Number(data.payableAmount) > 0
    ? Math.round(Number(data.payableAmount))
    : BOURSE_POUR_ELLES_PAYABLE;
  const { scholarshipAmount, newRemaining } = computeFixedScholarship(
    student.totalAmount,
    student.paidAmount || 0,
    payable
  );

  // Rebuild unpaid schedule lines around the new balance
  const unpaid = await db
    .select()
    .from(paymentSchedules)
    .where(and(eq(paymentSchedules.studentId, data.studentId), ne(paymentSchedules.status, "paye")));
  for (const line of unpaid) {
    await db.delete(paymentSchedules).where(eq(paymentSchedules.id, line.id));
  }

  if (newRemaining > 0) {
    const [formation] = await db.select().from(formations).where(eq(formations.id, student.formationId));
    const n = Math.max(1, formation?.installmentsCount || 4);
    const installments = buildInstallments(newRemaining, n);
    for (let i = 0; i < installments.length; i++) {
      await db.insert(paymentSchedules).values({
        studentId: data.studentId,
        title: `Mensualité ${i + 1} — ${BOURSE_POUR_ELLES_LABEL}`,
        amount: installments[i],
        dueDate: `Mois ${i + 1} de formation`,
        status: "en_attente",
      });
    }
  }

  const [updated] = await db
    .update(students)
    .set({
      scholarshipStatus: "valide",
      scholarshipType: BOURSE_POUR_ELLES_LABEL,
      scholarshipPayableAmount: payable,
      scholarshipPercent: null,
      scholarshipValidatedBy: data.adminName,
      scholarshipValidatedAt: new Date(),
      scholarshipAdminNote: data.adminNote || null,
      remainingAmount: newRemaining,
    })
    .where(eq(students.id, data.studentId))
    .returning();

  await db.insert(notifications).values({
    studentId: data.studentId,
    title: "Bourse Pour Elles validée 🎉",
    message: `Votre bourse a été validée. Montant couvert : ${scholarshipAmount.toLocaleString("fr-FR")} FCFA. Vous ne payez que ${payable.toLocaleString("fr-FR")} FCFA au total, quelle que soit la formation. Nouveau solde à payer : ${newRemaining.toLocaleString("fr-FR")} FCFA.`,
    type: "admission",
  });

  void sendScholarshipValidatedEmail({
    firstName: updated.firstName,
    lastName: updated.lastName,
    email: updated.email,
    studentNumber: updated.studentNumber,
    percent: 0,
    amountCovered: scholarshipAmount,
    newRemaining,
  });

  return updated;
}

export async function applyScholarshipDirectly(data: {
  studentId: number;
  adminName: string;
  payableAmount?: number;
  adminNote?: string;
}) {
  const [student] = await db.select().from(students).where(eq(students.id, data.studentId));
  if (!student) throw new Error("Étudiant introuvable");
  if (!["inscrit", "actif"].includes(student.status)) {
    throw new Error("Le compte de l'étudiant doit être validé avant d'appliquer une réduction");
  }
  if (student.scholarshipStatus === "valide") {
    throw new Error("Une bourse est déjà validée pour cet étudiant");
  }
  const [eligibilityFormation] = await db.select().from(formations).where(eq(formations.id, student.formationId));
  if (!isBoursePourEllesEligible(eligibilityFormation?.slug)) {
    throw new Error(
      `La ${BOURSE_POUR_ELLES_LABEL} n'est éligible que pour : ${boursePourEllesEligibleLabels()}.`
    );
  }

  const payable = Number.isFinite(data.payableAmount) && Number(data.payableAmount) > 0
    ? Math.round(Number(data.payableAmount))
    : BOURSE_POUR_ELLES_PAYABLE;
  const { scholarshipAmount, newRemaining } = computeFixedScholarship(
    student.totalAmount,
    student.paidAmount || 0,
    payable
  );

  // Rebuild unpaid schedule lines around the new balance
  const unpaid = await db
    .select()
    .from(paymentSchedules)
    .where(and(eq(paymentSchedules.studentId, data.studentId), ne(paymentSchedules.status, "paye")));
  for (const line of unpaid) {
    await db.delete(paymentSchedules).where(eq(paymentSchedules.id, line.id));
  }

  if (newRemaining > 0) {
    const [formation] = await db.select().from(formations).where(eq(formations.id, student.formationId));
    const n = Math.max(1, formation?.installmentsCount || 4);
    const installments = buildInstallments(newRemaining, n);
    for (let i = 0; i < installments.length; i++) {
      await db.insert(paymentSchedules).values({
        studentId: data.studentId,
        title: `Mensualité ${i + 1} — ${BOURSE_POUR_ELLES_LABEL}`,
        amount: installments[i],
        dueDate: `Mois ${i + 1} de formation`,
        status: "en_attente",
      });
    }
  }

  const [updated] = await db
    .update(students)
    .set({
      isScholarshipCandidate: true,
      scholarshipStatus: "valide",
      scholarshipType: BOURSE_POUR_ELLES_LABEL,
      scholarshipPayableAmount: payable,
      scholarshipPercent: null,
      scholarshipValidatedBy: data.adminName,
      scholarshipValidatedAt: new Date(),
      scholarshipAdminNote: data.adminNote || null,
      remainingAmount: newRemaining,
    })
    .where(eq(students.id, data.studentId))
    .returning();

  await db.insert(notifications).values({
    studentId: data.studentId,
    title: "Bourse Pour Elles appliquée 🎉",
    message: `La bourse ${BOURSE_POUR_ELLES_LABEL} a été appliquée à votre compte. Vous ne payez que ${payable.toLocaleString("fr-FR")} FCFA au total, quelle que soit la formation. Nouveau solde à payer : ${newRemaining.toLocaleString("fr-FR")} FCFA.`,
    type: "admission",
  });

  void sendScholarshipValidatedEmail({
    firstName: updated.firstName,
    lastName: updated.lastName,
    email: updated.email,
    studentNumber: updated.studentNumber,
    percent: 0,
    amountCovered: scholarshipAmount,
    newRemaining,
  });

  return updated;
}

export async function getScholarshipRequests() {
  await ensureDatabaseSeeded();
  const rows = await db
    .select({
      id: students.id,
      studentNumber: students.studentNumber,
      firstName: students.firstName,
      lastName: students.lastName,
      email: students.email,
      phone: students.phone,
      status: students.status,
      totalAmount: students.totalAmount,
      paidAmount: students.paidAmount,
      remainingAmount: students.remainingAmount,
      isScholarshipCandidate: students.isScholarshipCandidate,
      scholarshipStatus: students.scholarshipStatus,
      scholarshipType: students.scholarshipType,
      scholarshipProvider: students.scholarshipProvider,
      scholarshipPercent: students.scholarshipPercent,
      scholarshipPayableAmount: students.scholarshipPayableAmount,
      scholarshipJustificationUrl: students.scholarshipJustificationUrl,
      scholarshipDeclaredAt: students.scholarshipDeclaredAt,
      scholarshipValidatedBy: students.scholarshipValidatedBy,
      scholarshipAdminNote: students.scholarshipAdminNote,
      formationTitle: formations.title,
      formationSlug: formations.slug,
    })
    .from(students)
    .leftJoin(formations, eq(students.formationId, formations.id))
    .where(ne(students.scholarshipStatus, "none"))
    .orderBy(desc(students.scholarshipDeclaredAt));
  return rows.map((r) => ({
    ...r,
    scholarshipDeclaredAt:
      r.scholarshipDeclaredAt instanceof Date ? r.scholarshipDeclaredAt.toISOString() : null,
  }));
}

function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

/** Modules réellement cochés comme acquis par l'étudiant (moduleProgress = "done"). */
function getAcquiredModuleTitles(
  modulesJson: string | null | undefined,
  progressJson: string | null | undefined
): string[] {
  let progress: Record<string, string> = {};
  try {
    const parsed = progressJson ? JSON.parse(progressJson) : {};
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) progress = parsed;
  } catch {
    progress = {};
  }
  try {
    const modules = modulesJson ? JSON.parse(modulesJson) : [];
    if (!Array.isArray(modules)) return [];
    return modules
      .filter((m: any) => m && progress[String(m.moduleNumber)] === "done")
      .map((m: any) => String(m.title || m.moduleNumber || "").trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function getValidatedStudentTalents() {
  await ensureDatabaseSeeded();
  const rows = await db
    .select({
      id: students.id,
      studentNumber: students.studentNumber,
      firstName: students.firstName,
      lastName: students.lastName,
      city: students.city,
      avatarUrl: students.avatarUrl,
      cvUrl: students.cvUrl,
      status: students.status,
      starRating: students.starRating,
      galleryImages: students.galleryImages,
      practiceVideoUrl: students.practiceVideoUrl,
      moduleProgress: students.moduleProgress,
      professionalStatus: students.professionalStatus,
      formationTitle: formations.title,
      formationModules: formations.modules,
      validatedAt: students.validatedAt,
    })
    .from(students)
    .innerJoin(formations, eq(students.formationId, formations.id))
    .where(
      and(
        eq(students.profileVisible, true),
        isNotNull(students.validatedAt),
        inArray(students.status, ["inscrit", "actif", "termine", "alumni"])
      )
    );

  const publishedProjects = await db
    .select({
      studentId: studentProjects.studentId,
      id: studentProjects.id,
      title: studentProjects.title,
      tagline: studentProjects.tagline,
      coverImage: studentProjects.coverImage,
    })
    .from(studentProjects)
    .where(eq(studentProjects.status, "publie"));
  const projectsByStudent = new Map<number, typeof publishedProjects>();
  for (const p of publishedProjects) {
    if (!p.studentId) continue;
    const list = projectsByStudent.get(p.studentId) || [];
    list.push(p);
    projectsByStudent.set(p.studentId, list);
  }

  return rows.map((r) => {
    // Seuls les modules cochés par l'étudiant comme acquis sont affichés publiquement.
    const acquiredModules = getAcquiredModuleTitles(r.formationModules, r.moduleProgress);
    const studentProjectsList = projectsByStudent.get(r.id) || [];
    return {
      name: `${r.firstName} ${r.lastName}`,
      formation: r.formationTitle,
      skills: acquiredModules,
      status:
        r.professionalStatus?.trim() ||
        (r.status === "actif" ? "Disponible immédiatement" : "Recherche de stage"),
      campus: r.city || "Cotonou, Bénin",
      matricule: r.studentNumber,
      starRating: Math.min(5, Math.max(1, Number(r.starRating) || 1)),
      photoUrl: r.avatarUrl || undefined,
      cvUrl: r.cvUrl || undefined,
      galleryImages: parseStringArray(r.galleryImages).slice(0, 3),
      practiceVideoUrl: r.practiceVideoUrl || undefined,
      projects: studentProjectsList.map((p) => ({ id: p.id, title: p.title, tagline: p.tagline, coverImage: p.coverImage })),
    };
  });
}

function formatPaymentDate(date: Date) { return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date); }
function nextReceiptRef(id: number, prefix: "REC" | "TRX") { return `${prefix}-2026-${String(id).padStart(5, "0")}`; }
export async function recordPayment(data: { studentId: number; scheduleId?: number; amount: number; paymentMethod: string; recordedBy?: string; notes?: string; transactionRef?: string; }) {
  await ensureDatabaseSeeded();
  if (!Number.isInteger(data.amount) || data.amount <= 0) throw new Error("Montant invalide");
  return await db.transaction(async (tx) => {
    const [student] = await tx.select().from(students).where(eq(students.id, data.studentId)).for("update");
    if (!student) throw new Error("Étudiant introuvable");
    let schedule: typeof paymentSchedules.$inferSelect | null = null;
    if (data.scheduleId) {
      const [s] = await tx.select().from(paymentSchedules).where(eq(paymentSchedules.id, data.scheduleId)).for("update");
      if (!s || s.studentId !== student.id) throw new Error("Échéance introuvable pour cet étudiant");
      if (s.status === "paye") throw new Error("Cette échéance est déjà payée");
      if (data.amount > s.amount) throw new Error("Le montant dépasse l'échéance sélectionnée");
      schedule = s;
    }
    if (data.amount > student.remainingAmount) throw new Error("Le montant dépasse le solde restant");
    const [paymentInsert] = await tx.insert(payments).values({ receiptNumber: `TMP-REC-${randomBytes(8).toString("hex").toUpperCase()}`, studentId: student.id, scheduleId: schedule?.id || null, amount: data.amount, paymentMethod: data.paymentMethod, transactionRef: data.transactionRef || `TMP-TRX-${randomBytes(8).toString("hex").toUpperCase()}`, status: "valide", notes: data.notes || `Paiement pour ${student.firstName} ${student.lastName}`, recordedBy: data.recordedBy || "Portail en ligne (MTN/Moov)", paidAt: formatPaymentDate(new Date()) }).returning();
    const receiptNumber = nextReceiptRef(paymentInsert.id, "REC");
    const trxRef = data.transactionRef || nextReceiptRef(paymentInsert.id, "TRX");
    const verificationCode = `FC-SEC-${randomBytes(4).toString("hex").toUpperCase()}-${String(paymentInsert.id).padStart(4, "0")}`;
    const [paymentRecord] = await tx.update(payments).set({ receiptNumber, transactionRef: trxRef }).where(eq(payments.id, paymentInsert.id)).returning();
    if (schedule) await tx.update(paymentSchedules).set({ status: "paye", paidAt: paymentRecord.paidAt, transactionRef: trxRef }).where(eq(paymentSchedules.id, schedule.id));
    const [receiptRecord] = await tx.insert(receipts).values({ receiptNumber, paymentId: paymentRecord.id, studentId: student.id, verificationCode, qrData: `https://futurcraft.bj/recu/${receiptNumber}?code=${verificationCode}`, issuedAt: paymentRecord.paidAt }).returning();
    const newPaid = student.paidAmount + data.amount;
    const newRemaining = Math.max(0, student.totalAmount - newPaid);
    const newStatus = student.status === "preinscrit" || student.status === "inscrit" ? "actif" : student.status;
    await tx.update(students).set({ paidAmount: newPaid, remainingAmount: newRemaining, status: newStatus }).where(eq(students.id, student.id));
    await tx.insert(notifications).values({ studentId: student.id, title: "Nouveau reçu de paiement généré", message: `Votre versement de ${data.amount.toLocaleString("fr-FR")} FCFA a été validé. Reçu N° ${receiptNumber} disponible.`, type: "payment" });
    return { payment: paymentRecord, receipt: receiptRecord };
  });
}

/**
 * Annule un paiement validé : soldes de l'étudiant restaurés, échéance
 * remise en attente, reçu public supprimé et étudiant notifié.
 */
export async function cancelPayment(paymentId: number, options: { adminName: string; note?: string }) {
  await ensureDatabaseSeeded();
  return await db.transaction(async (tx) => {
    const [payment] = await tx.select().from(payments).where(eq(payments.id, paymentId)).for("update");
    if (!payment) throw new Error("Paiement introuvable");
    if (payment.status !== "valide") throw new Error("Seul un paiement validé peut être annulé");

    const [student] = await tx.select().from(students).where(eq(students.id, payment.studentId)).for("update");
    if (!student) throw new Error("Étudiant introuvable");

    if (payment.scheduleId) {
      await tx
        .update(paymentSchedules)
        .set({ status: "en_attente", paidAt: null, transactionRef: null })
        .where(eq(paymentSchedules.id, payment.scheduleId));
    }

    const newPaid = Math.max(0, student.paidAmount - payment.amount);
    await tx
      .update(students)
      .set({ paidAmount: newPaid, remainingAmount: Math.max(0, student.totalAmount - newPaid) })
      .where(eq(students.id, student.id));

    const noteSuffix = options.note?.trim() ? ` — ${options.note.trim()}` : "";
    const [updated] = await tx
      .update(payments)
      .set({
        status: "annule",
        notes: `${payment.notes || ""}${noteSuffix} [Annulé par ${options.adminName}]`,
      })
      .where(eq(payments.id, paymentId))
      .returning();

    await tx.delete(receipts).where(eq(receipts.paymentId, paymentId));

    await tx.insert(notifications).values({
      studentId: student.id,
      title: "Paiement annulé par l'administration",
      message: `Le paiement de ${payment.amount.toLocaleString("fr-FR")} FCFA (reçu ${payment.receiptNumber}) a été annulé par l'administration.${options.note?.trim() ? ` Motif : ${options.note.trim()}` : ""} Votre solde a été mis à jour.`,
      type: "payment",
    });
    return updated;
  });
}

/**
 * Transfère un paiement validé vers un autre étudiant : les soldes des deux
 * étudiants sont recalculés, le reçu public suit le nouveau titulaire.
 */
export async function transferPayment(
  paymentId: number,
  targetStudentId: number,
  options: { adminName: string; note?: string }
) {
  await ensureDatabaseSeeded();
  if (!Number.isInteger(targetStudentId) || targetStudentId <= 0) {
    throw new Error("Étudiant destinataire invalide");
  }
  return await db.transaction(async (tx) => {
    const [payment] = await tx.select().from(payments).where(eq(payments.id, paymentId)).for("update");
    if (!payment) throw new Error("Paiement introuvable");
    if (payment.status !== "valide") throw new Error("Seul un paiement validé peut être transféré");
    if (payment.studentId === targetStudentId) {
      throw new Error("Le paiement est déjà attribué à cet étudiant");
    }

    const [source] = await tx.select().from(students).where(eq(students.id, payment.studentId)).for("update");
    const [target] = await tx.select().from(students).where(eq(students.id, targetStudentId)).for("update");
    if (!source) throw new Error("Étudiant source introuvable");
    if (!target) throw new Error("Étudiant destinataire introuvable");
    if (payment.amount > target.remainingAmount) {
      throw new Error(
        `Le montant dépasse le solde restant de ${target.firstName} ${target.lastName} (${target.remainingAmount.toLocaleString("fr-FR")} FCFA)`
      );
    }

    const sourcePaid = Math.max(0, source.paidAmount - payment.amount);
    await tx
      .update(students)
      .set({ paidAmount: sourcePaid, remainingAmount: Math.max(0, source.totalAmount - sourcePaid) })
      .where(eq(students.id, source.id));

    const targetPaid = target.paidAmount + payment.amount;
    const targetStatus =
      target.status === "preinscrit" || target.status === "inscrit" ? "actif" : target.status;
    await tx
      .update(students)
      .set({
        paidAmount: targetPaid,
        remainingAmount: Math.max(0, target.totalAmount - targetPaid),
        status: targetStatus,
      })
      .where(eq(students.id, target.id));

    // Une échéance appartient à un étudiant : on la réinitialise et on détache le paiement.
    if (payment.scheduleId) {
      await tx
        .update(paymentSchedules)
        .set({ status: "en_attente", paidAt: null, transactionRef: null })
        .where(eq(paymentSchedules.id, payment.scheduleId));
    }

    const noteSuffix = options.note?.trim() ? ` — ${options.note.trim()}` : "";
    const [updated] = await tx
      .update(payments)
      .set({
        studentId: target.id,
        scheduleId: null,
        notes: `${payment.notes || ""}${noteSuffix} [Transféré de ${source.firstName} ${source.lastName} vers ${target.firstName} ${target.lastName} par ${options.adminName}]`,
      })
      .where(eq(payments.id, paymentId))
      .returning();

    await tx.update(receipts).set({ studentId: target.id }).where(eq(receipts.paymentId, paymentId));

    await tx.insert(notifications).values({
      studentId: source.id,
      title: "Paiement transféré par l'administration",
      message: `Le paiement de ${payment.amount.toLocaleString("fr-FR")} FCFA (reçu ${payment.receiptNumber}) a été transféré vers un autre étudiant. Votre solde a été mis à jour.`,
      type: "payment",
    });
    await tx.insert(notifications).values({
      studentId: target.id,
      title: "Nouveau reçu de paiement",
      message: `Un paiement de ${payment.amount.toLocaleString("fr-FR")} FCFA (reçu ${payment.receiptNumber}) vous a été attribué par l'administration. Votre reçu est disponible dans votre espace.`,
      type: "payment",
    });
    return updated;
  });
}

export async function getReceiptDetails(receiptNumber: string, options?: { verificationCode?: string; studentId?: number; includeSensitive?: boolean }) {
  await ensureDatabaseSeeded();
  const receiptRows = await db.select().from(receipts).where(eq(receipts.receiptNumber, receiptNumber));
  if (!receiptRows.length) return null;
  const receipt = receiptRows[0];
  if (options?.verificationCode && options.verificationCode !== receipt.verificationCode) return null;
  if (options?.studentId && options.studentId !== receipt.studentId) return null;
  const [payment] = await db.select().from(payments).where(eq(payments.id, receipt.paymentId));
  const [student] = await db.select().from(students).where(eq(students.id, receipt.studentId));
  const [formation] = student ? await db.select().from(formations).where(eq(formations.id, student.formationId)) : [null];
  if (!student) return null;
  const safeStudent = options?.includeSensitive ? student : { id: student.id, studentNumber: student.studentNumber, firstName: student.firstName, lastName: student.lastName };
  return { receipt, payment, student: safeStudent, formation };
}

export async function getAdminStats() {
  await ensureDatabaseSeeded();
  const allStudents = await db.select().from(students);
  const allPayments = await db.select().from(payments).orderBy(desc(payments.createdAt));
  const allFormations = await db.select().from(formations);

  const totalStudents = allStudents.length;
  const activeStudents = allStudents.filter((s) => s.status === "actif").length;
  const newInscriptions = allStudents.filter((s) => s.status === "preinscrit" || s.status === "en_attente").length;

  const totalExpectedAmount = allStudents.reduce((acc, s) => acc + s.totalAmount, 0);
  const totalCollectedAmount = allStudents.reduce((acc, s) => acc + s.paidAmount, 0);
  const totalRemainingAmount = allStudents.reduce((acc, s) => acc + s.remainingAmount, 0);

  const recoveryRate = totalExpectedAmount > 0 ? Math.round((totalCollectedAmount / totalExpectedAmount) * 100) : 0;

  return {
    totalStudents,
    activeStudents,
    newInscriptions,
    totalExpectedAmount,
    totalCollectedAmount,
    totalRemainingAmount,
    recoveryRate,
    formationsCount: allFormations.length,
    recentPayments: allPayments.slice(0, 10),
  };
}

export async function getProjects() {
  await ensureDatabaseSeeded();
  const rows = await db
    .select({
      project: studentProjects,
      studentNumber: students.studentNumber,
      studentAvatarUrl: students.avatarUrl,
      studentCvUrl: students.cvUrl,
      studentName: sql<string>`concat(${students.firstName}, ' ', ${students.lastName})`,
    })
    .from(studentProjects)
    .innerJoin(students, eq(studentProjects.studentId, students.id))
    .where(
      and(
        eq(studentProjects.status, "publie"),
        eq(students.profileVisible, true),
        isNotNull(students.validatedAt),
        inArray(students.status, ["inscrit", "actif", "termine", "alumni"])
      )
    )
    .orderBy(desc(studentProjects.isFeatured), desc(studentProjects.createdAt));
  return rows.map(({ project, ...student }) => ({ ...project, ...student }));
}

export async function getStudentProjects(studentId: number) {
  await ensureDatabaseSeeded();
  return await db
    .select()
    .from(studentProjects)
    .where(eq(studentProjects.studentId, studentId))
    .orderBy(desc(studentProjects.createdAt));
}

export async function getAdminStudentProjects() {
  await ensureDatabaseSeeded();
  return await db
    .select({
      id: studentProjects.id,
      studentId: studentProjects.studentId,
      studentNumber: students.studentNumber,
      studentName: sql<string>`concat(${students.firstName}, ' ', ${students.lastName})`,
      slug: studentProjects.slug,
      title: studentProjects.title,
      tagline: studentProjects.tagline,
      description: studentProjects.description,
      coverImage: studentProjects.coverImage,
      galleryImages: studentProjects.galleryImages,
      formationTitle: studentProjects.formationTitle,
      technologies: studentProjects.technologies,
      teamMembers: studentProjects.teamMembers,
      projectUrl: studentProjects.projectUrl,
      githubUrl: studentProjects.githubUrl,
      status: studentProjects.status,
      adminNote: studentProjects.adminNote,
      isFeatured: studentProjects.isFeatured,
      createdAt: studentProjects.createdAt,
    })
    .from(studentProjects)
    .leftJoin(students, eq(studentProjects.studentId, students.id))
    .orderBy(desc(studentProjects.createdAt));
}

export async function reviewStudentProject(
  id: number,
  action: "approve" | "reject",
  note?: string
) {
  await ensureDatabaseSeeded();
  const status = action === "approve" ? "publie" : "rejete";
  const [updated] = await db
    .update(studentProjects)
    .set({ status, adminNote: note?.trim() || null })
    .where(eq(studentProjects.id, id))
    .returning();
  if (!updated) return null;

  if (updated.studentId) {
    const [student] = await db
      .select({ firstName: students.firstName, lastName: students.lastName })
      .from(students)
      .where(eq(students.id, updated.studentId));
    const name = student ? `${student.firstName} ${student.lastName}` : "Étudiant";
    await db.insert(notifications).values({
      studentId: updated.studentId,
      title: action === "approve" ? "Projet publié sur le site" : "Projet non retenu",
      message:
        action === "approve"
          ? `Votre projet « ${updated.title} » a été validé par l'administration et est maintenant visible dans la galerie des projets étudiants.`
          : `Votre projet « ${updated.title} » n'a pas été publié.${note?.trim() ? ` Note de l'administration : ${note.trim()}` : " Vous pouvez le modifier et le soumettre à nouveau."}`,
      type: "admission",
    });
    void name;
  }
  return updated;
}

// ---------------------------------------------------------------------------
// Student change requests (any profile/payment change must be validated)
// ---------------------------------------------------------------------------

const CHANGE_REQUEST_FIELDS = ["firstName", "lastName", "phone", "whatsapp", "email", "city", "address"] as const;

export async function getStudentChangeRequests(studentId: number) {
  await ensureDatabaseSeeded();
  return await db
    .select()
    .from(studentChangeRequests)
    .where(eq(studentChangeRequests.studentId, studentId))
    .orderBy(desc(studentChangeRequests.createdAt));
}

export async function hasPendingChangeRequest(studentId: number) {
  await ensureDatabaseSeeded();
  const rows = await db
    .select({ id: studentChangeRequests.id })
    .from(studentChangeRequests)
    .where(
      and(
        eq(studentChangeRequests.studentId, studentId),
        eq(studentChangeRequests.status, "en_attente")
      )
    )
    .limit(1);
  return rows.length > 0;
}

export async function createStudentChangeRequest(data: {
  studentId: number;
  changes: Partial<Record<(typeof CHANGE_REQUEST_FIELDS)[number], string>>;
  paymentNote?: string;
}) {
  await ensureDatabaseSeeded();
  const clean: Record<string, string> = {};
  for (const field of CHANGE_REQUEST_FIELDS) {
    const value = data.changes[field];
    if (typeof value === "string" && value.trim()) clean[field] = value.trim();
  }
  if (Object.keys(clean).length === 0 && !data.paymentNote?.trim()) {
    throw new Error("Aucune modification demandée");
  }
  if (await hasPendingChangeRequest(data.studentId)) {
    throw new Error("Une demande de modification est déjà en attente de validation");
  }
  const [created] = await db
    .insert(studentChangeRequests)
    .values({
      studentId: data.studentId,
      payload: JSON.stringify(clean),
      paymentNote: data.paymentNote?.trim() || null,
      status: "en_attente",
    })
    .returning();

  await db.insert(notifications).values({
    studentId: data.studentId,
    title: "Demande de modification envoyée",
    message:
      "Votre demande de modification de profil a bien été reçue. Elle sera examinée par l'administration avant d'être appliquée.",
    type: "info",
  });
  return created;
}

export async function getAdminChangeRequests() {
  await ensureDatabaseSeeded();
  return await db
    .select({
      id: studentChangeRequests.id,
      studentId: studentChangeRequests.studentId,
      payload: studentChangeRequests.payload,
      paymentNote: studentChangeRequests.paymentNote,
      status: studentChangeRequests.status,
      adminNote: studentChangeRequests.adminNote,
      reviewedBy: studentChangeRequests.reviewedBy,
      createdAt: studentChangeRequests.createdAt,
      reviewedAt: studentChangeRequests.reviewedAt,
      studentNumber: students.studentNumber,
      studentName: sql<string>`concat(${students.firstName}, ' ', ${students.lastName})`,
      studentFirstName: students.firstName,
      studentLastName: students.lastName,
    })
    .from(studentChangeRequests)
    .innerJoin(students, eq(studentChangeRequests.studentId, students.id))
    .orderBy(desc(studentChangeRequests.createdAt));
}

export async function reviewStudentChangeRequest(
  id: number,
  action: "approve" | "reject",
  options: { note?: string; adminName: string }
) {
  await ensureDatabaseSeeded();
  const [request] = await db
    .select()
    .from(studentChangeRequests)
    .where(eq(studentChangeRequests.id, id));
  if (!request || request.status !== "en_attente") return null;

  const status = action === "approve" ? "approuvee" : "rejete";
  const [updated] = await db
    .update(studentChangeRequests)
    .set({
      status,
      adminNote: options.note?.trim() || null,
      reviewedBy: options.adminName,
      reviewedAt: new Date(),
    })
    .where(eq(studentChangeRequests.id, id))
    .returning();

  let changes: Partial<Record<(typeof CHANGE_REQUEST_FIELDS)[number], string>> = {};
  try {
    const parsed = JSON.parse(request.payload || "{}");
    if (parsed && typeof parsed === "object") changes = parsed;
  } catch {
    changes = {};
  }

  if (action === "approve" && Object.keys(changes).length > 0) {
    const patch: Record<string, unknown> = {};
    for (const field of CHANGE_REQUEST_FIELDS) {
      if (typeof changes[field] === "string" && changes[field].trim()) patch[field] = changes[field].trim();
    }
    if (Object.keys(patch).length > 0) {
      await db.update(students).set(patch).where(eq(students.id, request.studentId));
    }
  }

  const labels: Record<string, string> = {
    firstName: "prénom",
    lastName: "nom",
    phone: "téléphone",
    whatsapp: "WhatsApp",
    email: "email",
    city: "ville",
    address: "adresse",
  };
  const changedFields = Object.keys(changes)
    .map((key) => labels[key] || key)
    .join(", ");

  await db.insert(notifications).values({
    studentId: request.studentId,
    title:
      action === "approve"
        ? "Demande de modification acceptée"
        : "Demande de modification refusée",
    message:
      action === "approve"
        ? `Vos modifications (${changedFields || "voir la demande"}) ont été validées et appliquées à votre profil.${
            options.note?.trim() ? ` Note : ${options.note.trim()}` : ""
          }`
        : `Votre demande de modification n'a pas été retenue.${
            options.note?.trim() ? ` Raison : ${options.note.trim()}` : ""
          } Vous pouvez soumettre une nouvelle demande.`,
    type: "info",
  });

  return updated;
}

export async function createStudentProject(data: {
  studentId: number;
  title: string;
  tagline: string;
  description: string;
  coverImage: string;
  galleryImages?: string[];
  technologies: string[];
  projectUrl?: string;
  githubUrl?: string;
  status?: "en_attente" | "publie";
}) {
  await ensureDatabaseSeeded();
  const [student] = await db
    .select({
      id: students.id,
      studentNumber: students.studentNumber,
      firstName: students.firstName,
      lastName: students.lastName,
      status: students.status,
      profileVisible: students.profileVisible,
      validatedAt: students.validatedAt,
      formationTitle: formations.title,
    })
    .from(students)
    .innerJoin(formations, eq(students.formationId, formations.id))
    .where(eq(students.id, data.studentId));

  if (
    !student ||
    !student.profileVisible ||
    !student.validatedAt ||
    !["inscrit", "actif", "termine", "alumni"].includes(student.status)
  ) {
    throw new Error("Seuls les étudiants validés peuvent avoir un projet publié");
  }

  const [project] = await db
    .insert(studentProjects)
    .values({
      studentId: student.id,
      slug: `${slugify(data.title, "projet")}-${randomBytes(3).toString("hex")}`,
      title: data.title,
      tagline: data.tagline,
      description: data.description,
      coverImage: data.coverImage,
      galleryImages: JSON.stringify((data.galleryImages || []).slice(0, 6)),
      formationTitle: student.formationTitle,
      technologies: JSON.stringify(data.technologies),
      teamMembers: JSON.stringify([
        { name: `${student.firstName} ${student.lastName}`, role: "Étudiant" },
      ]),
      projectUrl: data.projectUrl || null,
      githubUrl: data.githubUrl || null,
      status: data.status || "publie",
      isFeatured: true,
    })
    .returning();

  return {
    ...project,
    studentNumber: student.studentNumber,
    studentName: `${student.firstName} ${student.lastName}`,
  };
}

export async function updateStudentProject(
  id: number,
  data: {
    studentId?: number;
    title?: string;
    tagline?: string;
    description?: string;
    coverImage?: string;
    galleryImages?: string[];
    technologies?: string[];
    projectUrl?: string | null;
    githubUrl?: string | null;
    status?: "en_attente" | "publie" | "rejete";
    adminNote?: string | null;
    isFeatured?: boolean;
  }
) {
  await ensureDatabaseSeeded();
  const patch: Record<string, unknown> = {};
  if (data.studentId !== undefined) {
    const [student] = await db
      .select({
        id: students.id,
        status: students.status,
        profileVisible: students.profileVisible,
        validatedAt: students.validatedAt,
        formationTitle: formations.title,
      })
      .from(students)
      .innerJoin(formations, eq(students.formationId, formations.id))
      .where(eq(students.id, data.studentId));
    if (
      !student ||
      !student.profileVisible ||
      !student.validatedAt ||
      !["inscrit", "actif", "termine", "alumni"].includes(student.status)
    ) {
      throw new Error("Seuls les étudiants validés peuvent avoir un projet publié");
    }
    patch.studentId = student.id;
    patch.formationTitle = student.formationTitle;
  }
  if (data.title !== undefined) patch.title = data.title;
  if (data.tagline !== undefined) patch.tagline = data.tagline;
  if (data.description !== undefined) patch.description = data.description;
  if (data.coverImage !== undefined) patch.coverImage = data.coverImage;
  if (data.galleryImages !== undefined) patch.galleryImages = JSON.stringify(data.galleryImages.slice(0, 6));
  if (data.technologies !== undefined) patch.technologies = JSON.stringify(data.technologies);
  if (data.projectUrl !== undefined) patch.projectUrl = data.projectUrl || null;
  if (data.githubUrl !== undefined) patch.githubUrl = data.githubUrl || null;
  if (data.status !== undefined) patch.status = data.status;
  if (data.adminNote !== undefined) patch.adminNote = data.adminNote;
  if (data.isFeatured !== undefined) patch.isFeatured = data.isFeatured;

  const [updated] = await db
    .update(studentProjects)
    .set(patch)
    .where(eq(studentProjects.id, id))
    .returning();
  return updated || null;
}

export async function deleteStudentProject(id: number) {
  await ensureDatabaseSeeded();
  const [project] = await db
    .delete(studentProjects)
    .where(eq(studentProjects.id, id))
    .returning({ id: studentProjects.id });
  return project || null;
}

export async function getEvents() {
  await ensureDatabaseSeeded();
  return await db.select().from(events);
}

export async function getBlogArticles() {
  await ensureDatabaseSeeded();
  return await db.select().from(blogArticles);
}

export async function getBlogArticleBySlug(slug: string) {
  await ensureDatabaseSeeded();
  const [row] = await db.select().from(blogArticles).where(eq(blogArticles.slug, slug)).limit(1);
  return row || null;
}

export async function getCompanyOffers() {
  await ensureDatabaseSeeded();
  return await db.select().from(companyOffers).orderBy(desc(companyOffers.createdAt));
}

export async function getPartnershipRequests() {
  await ensureDatabaseSeeded();
  const rows = await db.select().from(partnershipRequests).orderBy(desc(partnershipRequests.createdAt));
  return rows.map((r) => ({
    ...r,
    createdAt: new Date(r.createdAt).toISOString(),
  }));
}

export async function createPaymentRequest(data: {
  studentId: number;
  amount: number;
  method: string;
  phone: string;
}) {
  await ensureDatabaseSeeded();
  const reference = `PR-${Date.now().toString().slice(-6)}-${randomBytes(2).toString("hex").toUpperCase()}`;
  const [row] = await db
    .insert(paymentRequests)
    .values({
      studentId: data.studentId,
      amount: data.amount,
      method: data.method,
      phone: data.phone,
      status: "en_attente",
      reference,
    })
    .returning();
  return row;
}

export async function getPaymentRequests() {
  await ensureDatabaseSeeded();
  const rows = await db
    .select({
      id: paymentRequests.id,
      studentId: paymentRequests.studentId,
      amount: paymentRequests.amount,
      method: paymentRequests.method,
      phone: paymentRequests.phone,
      status: paymentRequests.status,
      reference: paymentRequests.reference,
      createdAt: paymentRequests.createdAt,
      studentFirstName: students.firstName,
      studentLastName: students.lastName,
      studentNumber: students.studentNumber,
    })
    .from(paymentRequests)
    .leftJoin(students, eq(paymentRequests.studentId, students.id))
    .orderBy(desc(paymentRequests.createdAt));
  return rows.map((r) => ({ ...r, createdAt: new Date(r.createdAt).toISOString() }));
}

export async function getStudentPaymentRequests(studentId: number) {
  await ensureDatabaseSeeded();
  const rows = await db
    .select()
    .from(paymentRequests)
    .where(eq(paymentRequests.studentId, studentId))
    .orderBy(desc(paymentRequests.createdAt));
  return rows.map((r) => ({ ...r, createdAt: new Date(r.createdAt).toISOString() }));
}

export async function confirmPaymentRequest(id: number) {
  await ensureDatabaseSeeded();
  const [req] = await db.select().from(paymentRequests).where(eq(paymentRequests.id, id)).limit(1);
  if (!req) throw new Error("Demande de paiement introuvable");
  if (req.status !== "en_attente") throw new Error("Cette demande a déjà été traitée");

  await db.update(paymentRequests).set({ status: "valide" }).where(eq(paymentRequests.id, id));

  const result = await recordPayment({
    studentId: req.studentId,
    amount: req.amount,
    paymentMethod: req.method,
    recordedBy: `Admin (Paiement en ligne ${req.phone})`,
    notes: `Paiement en ligne validé — Réf ${req.reference}`,
    transactionRef: req.reference,
  });

  return result;
}

export async function rejectPaymentRequest(id: number) {
  await ensureDatabaseSeeded();
  const [req] = await db.select().from(paymentRequests).where(eq(paymentRequests.id, id)).limit(1);
  if (!req) throw new Error("Demande de paiement introuvable");
  if (req.status !== "en_attente") throw new Error("Cette demande a déjà été traitée");

  await db.update(paymentRequests).set({ status: "rejete" }).where(eq(paymentRequests.id, id));
  return { success: true };
}

export async function updateFormation(
  slug: string,
  data: {
    title?: string;
    duration?: string;
    price?: number;
    registrationFee?: number;
    installmentsCount?: number;
    campus?: string;
    mode?: string;
    isActive?: boolean;
    isPopular?: boolean;
  }
) {
  await ensureDatabaseSeeded();
  const [row] = await db
    .update(formations)
    .set(data)
    .where(eq(formations.slug, slug))
    .returning();
  return row || null;
}

function slugify(value: string, fallbackPrefix = "article"): string {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s]+/g, "-")
    .replace(/-+/g, "-");
  return normalized || `${fallbackPrefix}-${randomBytes(3).toString("hex")}`;
}

export async function createBlogArticle(data: {
  title: string;
  slug?: string;
  excerpt: string;
  content: string;
  coverImage: string;
  author?: string;
  readTime?: string;
  category: string;
  publishedAt?: string;
}) {
  await ensureDatabaseSeeded();
  const [row] = await db
    .insert(blogArticles)
    .values({
      title: data.title,
      slug: data.slug || slugify(data.title),
      excerpt: data.excerpt,
      content: data.content,
      coverImage: data.coverImage,
      author: data.author || "Équipe Pédagogique FuturCraft",
      readTime: data.readTime || "5 min de lecture",
      category: data.category,
      publishedAt: data.publishedAt || new Date().toISOString(),
    })
    .returning();
  return row;
}

export async function updateBlogArticle(
  slug: string,
  data: {
    title?: string;
    newSlug?: string;
    excerpt?: string;
    content?: string;
    coverImage?: string;
    author?: string;
    readTime?: string;
    category?: string;
    publishedAt?: string;
  }
) {
  await ensureDatabaseSeeded();
  const { newSlug, ...rest } = data;
  const patch: Record<string, unknown> = { ...rest };
  if (newSlug) patch.slug = newSlug;
  const [row] = await db
    .update(blogArticles)
    .set(patch)
    .where(eq(blogArticles.slug, slug))
    .returning();
  return row || null;
}

export async function deleteBlogArticle(slug: string) {
  await ensureDatabaseSeeded();
  await db.delete(blogArticles).where(eq(blogArticles.slug, slug));
  return { success: true };
}
