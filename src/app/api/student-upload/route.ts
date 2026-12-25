import { NextRequest, NextResponse } from "next/server";
import { getStudentSession } from "@/lib/student-auth";
import { db } from "@/db";
import { students } from "@/db/schema";
import { eq } from "drizzle-orm";
import { sendAdminDocumentUploadEmail } from "@/lib/email";
import { deleteUpload, storeUpload, validateUploadFile } from "@/lib/uploads";

const MAX_AVATAR_BYTES = 10 * 1024 * 1024;
const MAX_CV_BYTES = 15 * 1024 * 1024;
const MAX_PROJECT_IMAGE_BYTES = 12 * 1024 * 1024;
const MAX_GALLERY_PHOTOS = 3;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const studentId = await getStudentSession();
  if (!studentId) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const [existing] = await db.select().from(students).where(eq(students.id, studentId));
    if (!existing) {
      return NextResponse.json({ error: "Étudiant non trouvé" }, { status: 404 });
    }

    const formData = await req.formData();
    const kind = String(formData.get("kind") || "avatar"); // 'avatar' | 'cv' | 'project' | 'gallery' | 'video'
    if (!["avatar", "cv", "project", "gallery", "video"].includes(kind)) {
      return NextResponse.json({ error: "Type de fichier inconnu" }, { status: 400 });
    }
    const file = formData.get("file");

    // Project media: upload to durable storage and return URL (no profile field update)
    if (kind === "project") {
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Aucune image sélectionnée" }, { status: 400 });
      }
      const validationError = validateUploadFile(file, "project", MAX_PROJECT_IMAGE_BYTES);
      if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
      const safeKey = existing.studentNumber.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase();
      const publicUrl = await storeUpload(file, "projects", `${safeKey}-media`);
      return NextResponse.json({ success: true, url: publicUrl });
    }

    // Portfolio gallery photo: appended to galleryImages (max 3).
    if (kind === "gallery") {
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Aucune photo sélectionnée" }, { status: 400 });
      }
      let current: string[] = [];
      try {
        const parsed = existing.galleryImages ? JSON.parse(existing.galleryImages) : [];
        if (Array.isArray(parsed)) current = parsed.map(String).filter(Boolean);
      } catch {
        current = [];
      }
      if (current.length >= MAX_GALLERY_PHOTOS) {
        return NextResponse.json({ error: `Maximum ${MAX_GALLERY_PHOTOS} photos « à l'œuvre » : supprimez-en une avant d'en ajouter.` }, { status: 400 });
      }
      const validationError = validateUploadFile(file, "gallery", MAX_PROJECT_IMAGE_BYTES);
      if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
      const safeKey = existing.studentNumber.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase();
      const publicUrl = await storeUpload(file, "students", `${safeKey}-gallery`);
      const next = [...current, publicUrl];
      await db.update(students).set({ galleryImages: JSON.stringify(next) }).where(eq(students.id, studentId));
      return NextResponse.json({ success: true, url: publicUrl, galleryImages: next });
    }

    // Practice video (« à l'œuvre »): one video, replaces the previous one.
    if (kind === "video") {
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Aucune vidéo sélectionnée" }, { status: 400 });
      }
      const validationError = validateUploadFile(file, "video", MAX_VIDEO_BYTES);
      if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
      const safeKey = existing.studentNumber.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase();
      const previousUrl = existing.practiceVideoUrl;
      const publicUrl = await storeUpload(file, "videos", `${safeKey}-practice`);
      await db.update(students).set({ practiceVideoUrl: publicUrl }).where(eq(students.id, studentId));
      await deleteUpload(previousUrl);
      return NextResponse.json({ success: true, url: publicUrl });
    }

    // Removal mode: no file, just clear the field and delete the stored file
    if (!(file instanceof File)) {
      const remove = String(formData.get("remove") || "") === "1";
      if (!remove) {
        return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });
      }
      const previousUrl = kind === "avatar" ? existing.avatarUrl : existing.cvUrl;
      await db
        .update(students)
        .set(kind === "avatar" ? { avatarUrl: null } : { cvUrl: null })
        .where(eq(students.id, studentId));
      await deleteUpload(previousUrl);
      return NextResponse.json({ success: true, removed: true });
    }

    const validationError = validateUploadFile(
      file,
      kind as "avatar" | "cv",
      kind === "cv" ? MAX_CV_BYTES : MAX_AVATAR_BYTES
    );
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const safeKey = existing.studentNumber.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase();
    const publicUrl = await storeUpload(file, "students", `${safeKey}-${kind}`);

    // Replace the previous file then persist the new URL
    const previousUrl = kind === "avatar" ? existing.avatarUrl : existing.cvUrl;
    await db
      .update(students)
      .set(kind === "avatar" ? { avatarUrl: publicUrl } : { cvUrl: publicUrl })
      .where(eq(students.id, studentId));
    await deleteUpload(previousUrl);

    void sendAdminDocumentUploadEmail({
      firstName: existing.firstName,
      lastName: existing.lastName,
      studentNumber: existing.studentNumber,
      kind: kind as "avatar" | "cv",
      url: publicUrl,
    });

    return NextResponse.json({ success: true, url: publicUrl });
  } catch (error: any) {
    console.error("POST /api/student-upload error:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur lors du téléversement du fichier" },
      { status: 500 }
    );
  }
}
