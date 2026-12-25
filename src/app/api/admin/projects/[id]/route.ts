import { NextRequest, NextResponse } from "next/server";
import { deleteStudentProject, updateStudentProject } from "@/lib/data-service";
import { requireAuth, getAdminName } from "@/lib/auth";
import { isManagedUploadUrl } from "@/lib/uploads";
import { revalidateProjectPages } from "@/lib/revalidate";
import { logAudit } from "@/lib/audit";

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function isValidImageUrl(value: string) {
  if (value.startsWith("/images/") && !value.includes("..")) return true;
  if (isManagedUploadUrl(value)) return true;
  return isValidHttpUrl(value);
}

function parseTechnologies(value: unknown): string[] | undefined {
  if (value === undefined) return undefined;
  const list = Array.isArray(value) ? value : String(value).split(",");
  return list.map((item) => String(item).trim()).filter(Boolean).slice(0, 8);
}

export async function PUT(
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
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Données de projet invalides" }, { status: 400 });
    }

    const patch: Parameters<typeof updateStudentProject>[1] = {};
    if (body.studentId !== undefined) {
      const studentId = Number(body.studentId);
      if (!Number.isInteger(studentId) || studentId <= 0) {
        return NextResponse.json({ error: "Étudiant invalide" }, { status: 400 });
      }
      patch.studentId = studentId;
    }
    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (!title) return NextResponse.json({ error: "Le titre est requis" }, { status: 400 });
      patch.title = title;
    }
    if (body.tagline !== undefined) patch.tagline = String(body.tagline).trim();
    if (body.description !== undefined) patch.description = String(body.description).trim();
    if (body.coverImage !== undefined) {
      const coverImage = String(body.coverImage).trim();
      if (!isValidImageUrl(coverImage)) {
        return NextResponse.json({ error: "URL de l'image principale invalide" }, { status: 400 });
      }
      patch.coverImage = coverImage;
    }
    if (body.galleryImages !== undefined) {
      const gallery = (Array.isArray(body.galleryImages) ? body.galleryImages : [])
        .map((u: unknown) => String(u).trim())
        .filter(Boolean)
        .slice(0, 6);
      if (gallery.some((u: string) => !isValidImageUrl(u))) {
        return NextResponse.json({ error: "Une image de la galerie possède une URL invalide" }, { status: 400 });
      }
      patch.galleryImages = gallery;
    }
    const technologies = parseTechnologies(body.technologies);
    if (technologies !== undefined) {
      if (technologies.length === 0) {
        return NextResponse.json({ error: "Au moins une compétence est requise" }, { status: 400 });
      }
      patch.technologies = technologies;
    }
    if (body.projectUrl !== undefined) {
      const url = String(body.projectUrl).trim();
      if (url && !isValidHttpUrl(url)) return NextResponse.json({ error: "Lien du projet invalide" }, { status: 400 });
      patch.projectUrl = url || null;
    }
    if (body.githubUrl !== undefined) {
      const url = String(body.githubUrl).trim();
      if (url && !isValidHttpUrl(url)) return NextResponse.json({ error: "Lien GitHub invalide" }, { status: 400 });
      patch.githubUrl = url || null;
    }
    if (body.isFeatured !== undefined) patch.isFeatured = Boolean(body.isFeatured);

    const project = await updateStudentProject(projectId, patch);
    if (!project) return NextResponse.json({ error: "Projet introuvable" }, { status: 404 });
    revalidateProjectPages();
    void logAudit({
      actor: getAdminName(),
      action: "update_project",
      targetType: "project",
      targetId: projectId,
      details: project.title,
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    });
    return NextResponse.json({ success: true, project });
  } catch (error: any) {
    console.error("PUT /api/admin/projects/[id] error:", error);
    if (error instanceof Error && error.message === "Seuls les étudiants validés peuvent avoir un projet publié") {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(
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

    const project = await deleteStudentProject(projectId);
    if (!project) {
      return NextResponse.json({ error: "Projet introuvable" }, { status: 404 });
    }

    void logAudit({
      actor: getAdminName(),
      action: "delete_project",
      targetType: "project",
      targetId: projectId,
      details: `Projet #${projectId} supprimé`,
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/projects/[id] error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
