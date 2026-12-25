import { NextRequest, NextResponse } from "next/server";
import { getStudentById } from "@/lib/data-service";
import { getStudentSession } from "@/lib/student-auth";
import { db } from "@/db";
import { students } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const studentId = await getStudentSession();
  if (!studentId) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  try {
    const studentData = await getStudentById(studentId);
    if (!studentData) {
      return NextResponse.json({ error: "Étudiant non trouvé" }, { status: 404 });
    }
    return NextResponse.json(studentData);
  } catch (error) {
    console.error("GET /api/student-me error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const studentId = await getStudentSession();
  if (!studentId) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const isSafeStudentFileUrl = (url: string) => {
      if (/^\/uploads\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9._-]+$/.test(url)) return true;
      try {
        const host = new URL(url).hostname;
        return host.endsWith(".public.blob.vercel-storage.com") || host.endsWith(".blob.vercel-storage.com");
      } catch {
        return false;
      }
    };
    const patch: Record<string, unknown> = {};
    // Identity/contact changes (name, phone, email, city, address) are no longer
    // applied directly: they must go through /api/student-change-requests and
    // the administration's validation.
    if (body.avatarUrl !== undefined) {
      const v = body.avatarUrl ? String(body.avatarUrl) : "";
      if (v && !isSafeStudentFileUrl(v)) return NextResponse.json({ error: "avatarUrl invalide" }, { status: 400 });
      patch.avatarUrl = v || null;
    }
    if (body.cvUrl !== undefined) {
      const v = body.cvUrl ? String(body.cvUrl) : "";
      if (v && !isSafeStudentFileUrl(v)) return NextResponse.json({ error: "cvUrl invalide" }, { status: 400 });
      patch.cvUrl = v || null;
    }
    // Portfolio « à l'œuvre » : 2-3 photos supplémentaires + 1 vidéo de pratique.
    if (body.galleryImages !== undefined) {
      const list = Array.isArray(body.galleryImages)
        ? body.galleryImages.map((u: unknown) => String(u || "").trim()).filter(Boolean)
        : null;
      if (!list || list.length > 3 || list.some((u: string) => !isSafeStudentFileUrl(u))) {
        return NextResponse.json({ error: "Galerie invalide (maximum 3 photos téléversées depuis votre espace)" }, { status: 400 });
      }
      patch.galleryImages = JSON.stringify(list);
    }
    if (body.practiceVideoUrl !== undefined) {
      const v = body.practiceVideoUrl ? String(body.practiceVideoUrl) : "";
      if (v && !isSafeStudentFileUrl(v)) return NextResponse.json({ error: "practiceVideoUrl invalide" }, { status: 400 });
      patch.practiceVideoUrl = v || null;
    }
    if (body.moduleProgress !== undefined) {
      const v = body.moduleProgress ? String(body.moduleProgress) : "";
      // validate JSON
      if (v) {
        try { JSON.parse(v); } catch { return NextResponse.json({ error: "moduleProgress invalide" }, { status: 400 }); }
      }
      patch.moduleProgress = v || null;
    }
    if (Object.keys(patch).length === 0) return NextResponse.json({ error: "Aucune modification" }, { status: 400 });

    const [updated] = await db
      .update(students)
      .set(patch)
      .where(eq(students.id, studentId))
      .returning();
    return NextResponse.json({ success: true, student: updated });
  } catch (error) {
    console.error("PATCH /api/student-me error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}