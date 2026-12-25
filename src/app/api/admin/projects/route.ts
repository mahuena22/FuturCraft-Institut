import { NextRequest, NextResponse } from "next/server";
import {
  createStudentProject,
  getAdminStudentProjects,
} from "@/lib/data-service";
import { requireAuth, getAdminName } from "@/lib/auth";
import { validateProjectInput } from "@/lib/project-validation";
import { revalidateProjectPages } from "@/lib/revalidate";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    return NextResponse.json(await getAdminStudentProjects());
  } catch (error) {
    console.error("GET /api/admin/projects error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Données de projet invalides" }, { status: 400 });
    }

    const parsed = validateProjectInput(body, true);
    if (parsed.error || !parsed.value) {
      return NextResponse.json({ error: parsed.error || "Données invalides" }, { status: 400 });
    }

    const project = await createStudentProject({
      ...parsed.value,
      status: "publie",
    });
    revalidateProjectPages();
    void logAudit({
      actor: getAdminName(),
      action: "create_project",
      targetType: "project",
      targetId: project.id,
      details: `${parsed.value.title} — étudiant #${parsed.value.studentId}`,
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    });
    return NextResponse.json({ success: true, project }, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/admin/projects error:", error);
    if (error instanceof Error && error.message === "Seuls les étudiants validés peuvent avoir un projet publié") {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
