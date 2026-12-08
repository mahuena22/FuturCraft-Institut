import { NextRequest, NextResponse } from "next/server";
import { createStudentWithPlan, getFormations } from "@/lib/data-service";
import { sendInscriptionEmails } from "@/lib/email";
import { getClientIp, rateLimitKey, recordAttempt, resetAttempts, tooManyAttempts } from "@/lib/rate-limit";
import { storeUpload } from "@/lib/uploads";
import { db } from "@/db";
import { students } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const key = rateLimitKey(ip, "inscription-post");
  const limit = await tooManyAttempts(key);
  if (limit.blocked) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez plus tard.", retryAfter: limit.retryAfterSeconds },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }
  try {
    const contentType = req.headers.get("content-type") || "";
    let body: any = {};
    let avatarFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      for (const [k, v] of fd.entries()) {
        if (k === "avatar" && v instanceof File) {
          avatarFile = v;
        } else if (!(v instanceof File)) {
          body[k] = v;
        }
      }
    } else {
      body = await req.json().catch(() => ({}));
    }

    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    if (!body.firstName || !body.lastName || !email || !phone || !body.formationId) {
      await recordAttempt(key);
      return NextResponse.json(
        { error: "Veuillez renseigner tous les champs obligatoires (nom, prénom, email, téléphone, formation)" },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      await recordAttempt(key);
      return NextResponse.json({ error: "Email invalide" }, { status: 400 });
    }

    const student = await createStudentWithPlan({
      firstName: String(body.firstName).trim(),
      lastName: String(body.lastName).trim(),
      gender: body.gender || "M",
      email,
      phone,
      whatsapp: body.whatsapp,
      city: body.city,
      formationId: Number(body.formationId),
      promotionId: body.promotionId ? Number(body.promotionId) : undefined,
      previousDiploma: body.previousDiploma,
      studyLevel: body.studyLevel,
      previousSchool: body.previousSchool,
      guardianName: body.guardianName,
      guardianPhone: body.guardianPhone,
      guardianRelation: body.guardianRelation,
      residenceCountry: body.residenceCountry,
      isScholarshipCandidate: body.scholarshipCandidate === true || body.scholarshipCandidate === "true" || body.scholarshipCandidate === "on",
      formationStartDate: typeof body.formationStartDate === "string" ? body.formationStartDate : undefined,
      candidateStatus: body.candidateStatus,
      previousYear: typeof body.previousYear === "string" ? body.previousYear : undefined,
      previousStudentNumber: typeof body.previousStudentNumber === "string" ? body.previousStudentNumber : undefined,
    });

    // Optional avatar upload (if provided)
    if (avatarFile && avatarFile.size > 0) {
      const ext = (avatarFile.name.split(".").pop() || "jpg").toLowerCase();
      const allowed = ["jpg", "jpeg", "png", "webp", "gif"];
      if (allowed.includes(ext) && avatarFile.size <= 6 * 1024 * 1024) {
        try {
          const safeKey = student.studentNumber.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase();
          const publicUrl = await storeUpload(avatarFile, "students", `${safeKey}-avatar`);
          await db.update(students).set({ avatarUrl: publicUrl }).where(eq(students.id, student.id));
          (student as any).avatarUrl = publicUrl;
        } catch (e) {
          console.error("avatar upload during inscription failed:", e);
        }
      }
    }

    const [formation] = await getFormations().then((rows) => rows.filter((f) => f.id === student.formationId));
    void sendInscriptionEmails({
      studentNumber: student.studentNumber,
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      formationTitle: formation?.title || "Formation FuturCraft",
      totalAmount: student.totalAmount,
      phone: student.phone,
    });

    await resetAttempts(key);
    return NextResponse.json({
      success: true,
      message: "Préinscription enregistrée. Votre dossier est en attente de validation par l'administration.",
      pendingValidation: true,
      studentNumber: student.studentNumber,
      student,
    });
  } catch (error: any) {
    console.error("POST /api/inscriptions error:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur lors de l'enregistrement de l'inscription" },
      { status: 500 }
    );
  }
}
