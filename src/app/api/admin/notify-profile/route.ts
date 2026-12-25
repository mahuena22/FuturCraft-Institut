import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { notifications, students } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, getAdminSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { getProfileCompleteness } from "@/lib/profile-completeness";

// POST /api/admin/notify-profile { studentId }
// Envoie à l'étudiant une notification l'invitant à compléter les éléments
// manquants de son profil public (campagne « profils complets »).
export async function POST(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const body = await req.json().catch(() => ({}));
    const studentId = Number(body.studentId);
    if (!Number.isInteger(studentId) || studentId <= 0) {
      return NextResponse.json({ error: "studentId requis" }, { status: 400 });
    }

    const [student] = await db.select().from(students).where(eq(students.id, studentId)).limit(1);
    if (!student) return NextResponse.json({ error: "Étudiant introuvable" }, { status: 404 });

    const completeness = getProfileCompleteness(student);
    if (completeness.isComplete) {
      return NextResponse.json({ error: "Ce profil est déjà complet", complete: true }, { status: 400 });
    }

    const missingLabels = completeness.missing.map((m) => m.label);
    const message =
      `Bonjour ${student.firstName}, votre profil FuturCraft est complété à ${completeness.percent}% (${completeness.doneCount}/${completeness.total}). ` +
      `Pour attirer les recruteurs sur la page Entreprises, il vous reste à ajouter : ${missingLabels.join(", ")}. ` +
      `Rendez-vous dans « Mon profil » de votre espace étudiant pour les ajouter en quelques minutes.`;

    await db.insert(notifications).values({
      studentId: student.id,
      title: "Complétez votre profil pour les recruteurs",
      message,
      type: "info",
    });

    const session = await getAdminSession();
    void logAudit({
      actor: session?.name || "Administration",
      action: "notify_profile_incomplete",
      targetType: "student",
      targetId: student.id,
      details: `Relance profil incomplet (${completeness.percent}%) — manque : ${missingLabels.join(", ")}`,
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    });

    return NextResponse.json({ success: true, missing: missingLabels, percent: completeness.percent });
  } catch (error) {
    console.error("POST /api/admin/notify-profile error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
