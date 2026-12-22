import { NextRequest, NextResponse } from "next/server";
import {
  createStudentProject,
  getAdminStudentProjects,
} from "@/lib/data-service";
import { requireAuth } from "@/lib/auth";
import { isManagedUploadUrl } from "@/lib/uploads";

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function isValidCoverImage(value: string) {
  if (value.startsWith("/images/") && !value.includes("..")) return true;
  if (isManagedUploadUrl(value)) return true;
  return isValidHttpUrl(value);
}

function parseTechnologies(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean).slice(0, 8);
  }
  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 8);
  }
  return [];
}

function parseGallery(value: unknown): string[] | undefined {
  if (value === undefined) return undefined;
  const list = Array.isArray(value) ? value : [];
  return list.map((item) => String(item).trim()).filter(Boolean).slice(0, 6);
}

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

    const studentId = Number(body.studentId);
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const tagline = typeof body.tagline === "string" ? body.tagline.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const coverImage = typeof body.coverImage === "string" ? body.coverImage.trim() : "";
    const galleryImages = parseGallery(body.galleryImages) || [];
    const technologies = parseTechnologies(body.technologies);
    const projectUrl = typeof body.projectUrl === "string" ? body.projectUrl.trim() : "";
    const githubUrl = typeof body.githubUrl === "string" ? body.githubUrl.trim() : "";

    if (!Number.isInteger(studentId) || studentId <= 0 || !title || !tagline || !description || !coverImage || technologies.length === 0) {
      return NextResponse.json(
        { error: "Étudiant, titre, rôle/résumé, description, image et compétences sont requis" },
        { status: 400 }
      );
    }

    if (!isValidCoverImage(coverImage)) {
      return NextResponse.json({ error: "L'image principale doit être une URL valide (HTTP/HTTPS) ou un fichier importé" }, { status: 400 });
    }
    if (galleryImages.some((url) => !isValidCoverImage(url))) {
      return NextResponse.json({ error: "Une image de la galerie possède une URL invalide" }, { status: 400 });
    }
    if ((projectUrl && !isValidHttpUrl(projectUrl)) || (githubUrl && !isValidHttpUrl(githubUrl))) {
      return NextResponse.json({ error: "Les liens du projet doivent commencer par https:// ou http://" }, { status: 400 });
    }

    const project = await createStudentProject({
      studentId,
      title,
      tagline,
      description,
      coverImage,
      galleryImages,
      technologies,
      projectUrl,
      githubUrl,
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
