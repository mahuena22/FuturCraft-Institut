import { isManagedUploadUrl } from "@/lib/uploads";

export function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function isValidImageUrl(value: string) {
  if (value.startsWith("/images/") && !value.includes("..")) return true;
  if (isManagedUploadUrl(value)) return true;
  return isValidHttpUrl(value);
}

export function parseTechnologies(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean).slice(0, 8);
  }
  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 8);
  }
  return [];
}

export function parseGallery(value: unknown): string[] {
  const list = Array.isArray(value) ? value : [];
  return list.map((item) => String(item).trim()).filter(Boolean).slice(0, 6);
}

export function validateProjectInput(body: Record<string, any>, requireStudentId: boolean) {
  const studentId = Number(body.studentId);
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const tagline = typeof body.tagline === "string" ? body.tagline.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const coverImage = typeof body.coverImage === "string" ? body.coverImage.trim() : "";
  const galleryImages = parseGallery(body.galleryImages);
  const technologies = parseTechnologies(body.technologies);
  const projectUrl = typeof body.projectUrl === "string" ? body.projectUrl.trim() : "";
  const githubUrl = typeof body.githubUrl === "string" ? body.githubUrl.trim() : "";

  if (requireStudentId && (!Number.isInteger(studentId) || studentId <= 0)) {
    return { error: "Étudiant invalide" };
  }
  if (!title || !tagline || !description || !coverImage || technologies.length === 0) {
    return { error: "Titre, rôle/résumé, description, image de couverture et compétences sont requis" };
  }
  if (!isValidImageUrl(coverImage)) {
    return { error: "L'image principale doit être un fichier importé ou une URL valide (HTTP/HTTPS)" };
  }
  if (galleryImages.some((url) => !isValidImageUrl(url))) {
    return { error: "Une image de la galerie possède une URL invalide" };
  }
  if ((projectUrl && !isValidHttpUrl(projectUrl)) || (githubUrl && !isValidHttpUrl(githubUrl))) {
    return { error: "Les liens du projet doivent commencer par https:// ou http://" };
  }

  return {
    value: {
      studentId,
      title,
      tagline,
      description,
      coverImage,
      galleryImages,
      technologies,
      projectUrl,
      githubUrl,
    },
  };
}
