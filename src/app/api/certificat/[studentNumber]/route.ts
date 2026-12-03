import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { students, formations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth } from "@/lib/auth";
import { getStudentSession } from "@/lib/student-auth";
import { generateCertificatePdf, buildCertificateNumber } from "@/lib/certificate";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ studentNumber: string }> }
) {
  try {
    const { studentNumber } = await context.params;
    const isAdmin = !(await requireAuth());
    const sessionStudentId = await getStudentSession();

    const [student] = await db
      .select()
      .from(students)
      .where(eq(students.studentNumber, studentNumber.toUpperCase()))
      .limit(1);

    if (!student) {
      return NextResponse.json({ error: "Étudiant introuvable" }, { status: 404 });
    }

    const isSelf = sessionStudentId === student.id;
    if (!isAdmin && !isSelf) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Eligibility: student must be validated; certificate for completed training
    const eligibleStatuses = isAdmin ? ["inscrit", "actif", "termine"] : ["termine", "actif"];
    if (!eligibleStatuses.includes(student.status)) {
      return NextResponse.json(
        { error: "Le certificat est disponible une fois la formation validée par l'administration." },
        { status: 403 }
      );
    }

    const [formation] = await db.select().from(formations).where(eq(formations.id, student.formationId));
    const formationTitle = student.customFormation || formation?.title || "Formation FuturCraft";
    const formationDuration = formation?.duration || "—";

    const certificateNumber = buildCertificateNumber(student.id);
    const verifyUrl = `https://futurcraft.bj/certificat/${student.studentNumber}`;

    const pdfBytes = await generateCertificatePdf({
      certificateNumber,
      firstName: student.firstName,
      lastName: student.lastName,
      studentNumber: student.studentNumber,
      formationTitle,
      formationDuration,
      startDate: student.formationStartDate,
      issueDate: new Date(),
      verifyUrl,
      instituteName: "FuturCraft Institut",
      instituteLocation: "Godomey, Abomey-Calavi — République du Bénin",
    });

    if (isAdmin && !isSelf) {
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
      void logAudit({
        actor: "Admin",
        action: "generate_certificate",
        targetType: "student",
        targetId: student.id,
        details: certificateNumber,
        ip,
      });
    }

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="certificat-${student.studentNumber}.pdf"`,
      },
    });
  } catch (error) {
    console.error("GET /api/certificat error:", error);
    return NextResponse.json({ error: "Erreur lors de la génération du certificat" }, { status: 500 });
  }
}
