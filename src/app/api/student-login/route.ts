import { NextRequest, NextResponse } from "next/server";
import {
  recordAttempt,
  resetAttempts,
  tooManyAttempts,
  rateLimitKey,
  getClientIp,
} from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const studentNumber = String(body.studentNumber || "").trim();
    const phone = String(body.phone || "").trim();

    const ip = getClientIp(req);
    const matriculeKey = rateLimitKey(ip, `student|${studentNumber}`);
    const ipKey = rateLimitKey(ip, "student-ip");

    const limit = await tooManyAttempts(matriculeKey);
    const ipLimit = await tooManyAttempts(ipKey);
    if (limit.blocked || ipLimit.blocked) {
      const retryAfter = Math.max(limit.retryAfterSeconds, ipLimit.retryAfterSeconds);
      return NextResponse.json(
        {
          error:
            "Trop de tentatives. Compte temporairement bloqué. Réessayez plus tard.",
          retryAfter,
        },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        }
      );
    }

    if (!studentNumber || !phone) {
      await recordAttempt(matriculeKey);
      await recordAttempt(ipKey);
      return NextResponse.json(
        { error: "Veuillez saisir votre matricule et votre numéro de téléphone" },
        { status: 400 }
      );
    }

    const [{ findStudentByCredentials }, { createStudentSession }] = await Promise.all([
      import("@/lib/data-service"),
      import("@/lib/student-auth"),
    ]);
    const student = await findStudentByCredentials(studentNumber, phone);
    if (!student) {
      await recordAttempt(matriculeKey);
      await recordAttempt(ipKey);
      return NextResponse.json(
        { error: "Matricule ou téléphone incorrect. Vérifiez vos informations." },
        { status: 401 }
      );
    }

    if (student.status === "preinscrit") {
      return NextResponse.json(
        {
          error:
            "Votre compte est en attente de validation par l'administration. Vous pourrez vous connecter dès que votre dossier aura été validé.",
          pendingValidation: true,
        },
        { status: 403 }
      );
    }

    if (student.status === "rejete") {
      return NextResponse.json(
        {
          error:
            student.validationNote
              ? `Votre dossier n'a pas été validé. Raison : ${student.validationNote}. Veuillez contacter l'administration pour plus d'informations.`
              : "Votre dossier n'a pas été validé par l'administration. Veuillez nous contacter pour plus d'informations.",
          rejected: true,
        },
        { status: 403 }
      );
    }

    await resetAttempts(matriculeKey);
    await createStudentSession(student.id);
    return NextResponse.json({ success: true, studentId: student.id, name: student.firstName });
  } catch (error: any) {
    console.error("POST /api/student-login error:", error);
    const message = error instanceof Error ? error.message : "";
    if (/DATABASE_URL|SESSION_SECRET|missing|required/i.test(message)) {
      return NextResponse.json(
        { error: "Configuration serveur incomplète : variables d'environnement manquantes sur ce déploiement." },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}