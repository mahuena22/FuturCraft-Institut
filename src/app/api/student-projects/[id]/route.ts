import { NextRequest, NextResponse } from "next/server";
import { getStudentSession } from "@/lib/student-auth";
import { db } from "@/db";
import { studentProjects } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import {
  getStudentById,
  updateStudentProject,
} from "@/lib/data-service";
import { validateProjectInput } from "@/lib/project-validation";
import { sendAdminProjectSubmittedEmail } from "@/lib/email";
import { revalidateProjectPages } from "@/lib/revalidate";

function parseId(raw: string) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const studentId = await getStudentSession();
  if (!studentId) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const id = parseId((await context.params).id);
  if (!id) return NextResponse.json({ error: "Identifiant invalide" }, { status: 400 });

  try {
    const [existing] = await db
      .select()
      .from(studentProjects)
      .where(and(eq(studentProjects.id, id), eq(studentProjects.studentId, studentId)));
    if (!existing) return NextResponse.json({ error: "Projet introuvable" }, { status: 404 });

    const body = await req.json().catch(() => ({}));
    const parsed = validateProjectInput({ ...body, studentId }, true);
    if (parsed.error || !parsed.value) {
      return NextResponse.json({ error: parsed.error || "Données invalides" }, { status: 400 });
    }

    const project = await updateStudentProject(id, {
      ...parsed.value,
      status: "en_attente",
      adminNote: null,
    });

    const record = await getStudentById(studentId);
    if (record) {
      void sendAdminProjectSubmittedEmail({
        firstName: record.student.firstName,
        lastName: record.student.lastName,
        studentNumber: record.student.studentNumber,
        title: parsed.value.title,
      });
    }
    revalidateProjectPages();
    return NextResponse.json({ success: true, project, message: "Projet soumis à une nouvelle validation." });
  } catch (error) {
    console.error("PUT /api/student-projects/[id] error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const studentId = await getStudentSession();
  if (!studentId) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const id = parseId((await context.params).id);
  if (!id) return NextResponse.json({ error: "Identifiant invalide" }, { status: 400 });

  try {
    const deleted = await db
      .delete(studentProjects)
      .where(and(eq(studentProjects.id, id), eq(studentProjects.studentId, studentId)))
      .returning({ id: studentProjects.id });
    if (deleted.length === 0) {
      return NextResponse.json({ error: "Projet introuvable" }, { status: 404 });
    }
    revalidateProjectPages();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/student-projects/[id] error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
