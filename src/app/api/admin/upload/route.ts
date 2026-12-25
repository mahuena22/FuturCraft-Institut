import { NextRequest, NextResponse } from "next/server";
import { requireAuth, getAdminName } from "@/lib/auth";
import { storeUpload, validateUploadFile } from "@/lib/uploads";
import { logAudit } from "@/lib/audit";

const KIND_CONFIG: Record<string, { folder: string; prefix: string; fileKind: "avatar" | "cv" | "project" | "article" | "formation"; maxBytes: number }> = {
  avatar: { folder: "students", prefix: "avatar", fileKind: "avatar", maxBytes: 10 * 1024 * 1024 },
  cv: { folder: "cvs", prefix: "cv", fileKind: "cv", maxBytes: 15 * 1024 * 1024 },
  project: { folder: "projects", prefix: "project", fileKind: "project", maxBytes: 12 * 1024 * 1024 },
  article: { folder: "articles", prefix: "article", fileKind: "article", maxBytes: 12 * 1024 * 1024 },
  formation: { folder: "formations", prefix: "formation", fileKind: "formation", maxBytes: 12 * 1024 * 1024 },
};

export async function POST(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;

  try {
    const formData = await req.formData();
    const kind = String(formData.get("kind") || "avatar");
    const config = KIND_CONFIG[kind] || KIND_CONFIG.project;
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Aucun fichier sélectionné." }, { status: 400 });
    }

    const validationError = validateUploadFile(file, config.fileKind, config.maxBytes);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const publicUrl = await storeUpload(file, config.folder, config.prefix);
    const filename = publicUrl.split("/").pop() || "fichier";

    void logAudit({
      actor: getAdminName(),
      action: "upload_file",
      targetType: kind,
      details: filename,
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    });

    return NextResponse.json({ success: true, url: publicUrl, filename });
  } catch (error: any) {
    console.error("POST /api/admin/upload error:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur lors du téléversement du fichier." },
      { status: 500 }
    );
  }
}
