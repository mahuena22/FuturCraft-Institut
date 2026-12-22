import { NextRequest, NextResponse } from "next/server";
import { getStudentSession } from "@/lib/student-auth";
import {
  createStudentProject,
  getStudentById,
  getStudentProjects,
} from "@/lib/data-service";
import { validateProjectInput } from "@/lib/project-validation";
import { sendAdminProjectSubmittedEmail } from "@/lib/email";
import { revalidateProjectPages } from "@/lib/revalidate";

export async function GET() {
  const studentId = await getStudentSession();
  if (!studentId) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  try {
    return NextResponse.json(await getStudentProjects(studentId));
  } catch (error) {
    console.error("GET /api/student-projects error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const studentId = await getStudentSession();
  if (!studentId) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  try {
    const body = await req.json().catch(() => ({}));
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Données de projet invalides" }, { status: 400 });
    }

    const parsed = validateProjectInput({ ...body, studentId }, true);
    if (parsed.error || !parsed.value) {
      return NextResponse.json({ error: parsed.error || "Données invalides" }, { status: 400 });
    }

    const project = await createStudentProject({
      ...parsed.value,
      studentId,
      status: "en_attente",
    });

    const record = await getStudentById(studentId);
    if (record) {
      void sendAdminProjectSubmittedEmail({
        firstName: record.student.firstName,
        lastName: record.student.lastName,
        studentNumber: record.student.studentNumber,
        title: project.title,
      });
    }
    revalidateProjectPages();

    return NextResponse.json(
      {
        success: true,
        project,
        message: "Projet soumis à l'administration. Il sera publié après validation.",
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST /api/student-projects error:", error);
    if (error instanceof Error && error.message === "Seuls les étudiants validés peuvent avoir un projet publié") {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
