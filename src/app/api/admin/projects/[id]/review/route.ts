import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { reviewStudentProject } from "@/lib/data-service";
import { revalidateProjectPages } from "@/lib/revalidate";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const { id } = await context.params;
    const projectId = Number(id);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return NextResponse.json({ error: "Identifiant de projet invalide" }, { status: 400 });
    }
    const body = await req.json().catch(() => ({}));
    const action = body?.action;
    if (action !== "approve" && action !== "reject") {
      return NextResponse.json({ error: "Action invalide" }, { status: 400 });
    }

    const project = await reviewStudentProject(
      projectId,
      action,
      typeof body.note === "string" ? body.note : undefined
    );
    if (!project) return NextResponse.json({ error: "Projet introuvable" }, { status: 404 });

    revalidateProjectPages();
    return NextResponse.json({
      success: true,
      project,
      message: action === "approve" ? "Projet validé et publié sur le site." : "Projet refusé ; l'étudiant a été notifié.",
    });
  } catch (error) {
    console.error("POST /api/admin/projects/[id]/review error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
