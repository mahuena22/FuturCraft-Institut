import { mkdir, writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { del, put } from "@vercel/blob";

const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN;
const BLOB_STORE_ID = process.env.BLOB_STORE_ID;

export const ALLOWED_IMAGE_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "avif",
  "heic",
  "heif",
  "bmp",
];

export const ALLOWED_DOCUMENT_EXTENSIONS = ["pdf"];

export const ALLOWED_VIDEO_EXTENSIONS = ["mp4", "webm", "mov", "m4v"];

export function getFileExtension(filename: string) {
  return (filename.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function validateUploadFile(
  file: File,
  kind: "avatar" | "cv" | "project" | "article" | "gallery" | "video" | "formation",
  maxBytes = 15 * 1024 * 1024
): string | null {
  const ext = getFileExtension(file.name);
  if (kind === "video") {
    if (!ALLOWED_VIDEO_EXTENSIONS.includes(ext)) {
      return "Format vidéo non supporté (MP4, WebM, MOV acceptés).";
    }
    if (file.type && !file.type.startsWith("video/") && file.type !== "application/octet-stream") {
      return "Le fichier sélectionné n'est pas une vidéo valide.";
    }
  } else if (kind === "cv") {
    if (!ALLOWED_DOCUMENT_EXTENSIONS.includes(ext)) {
      return "Le CV doit être au format PDF.";
    }
    if (file.type && !["application/pdf", "application/x-pdf"].includes(file.type)) {
      return "Le fichier sélectionné n'est pas un PDF valide.";
    }
  } else if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext)) {
    return "Format d'image non supporté (JPG, PNG, WebP, GIF, AVIF, HEIC acceptés).";
  } else if (file.type && !file.type.startsWith("image/") && file.type !== "application/octet-stream") {
    return "Le fichier sélectionné n'est pas une image valide.";
  }

  if (file.size <= 0) return "Le fichier est vide.";
  if (file.size > maxBytes) {
    return `Fichier trop volumineux (maximum ${Math.round(maxBytes / (1024 * 1024))} Mo).`;
  }
  return null;
}

export function isBlobConfigured() {
  return Boolean(BLOB_TOKEN || BLOB_STORE_ID);
}

export function isManagedUploadUrl(url: string | null | undefined) {
  if (!url) return false;
  if (url.startsWith("/uploads/")) return true;
  try {
    const host = new URL(url).hostname;
    return host.endsWith(".public.blob.vercel-storage.com") || host.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
}

function safeFilename(name: string) {
  const ext = getFileExtension(name) || "bin";
  return `${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
}

export async function storeUpload(file: File, folder: string, prefix: string) {
  const cleanBase = file.name
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 30);
  const filename = `${prefix}_${cleanBase || "file"}_${safeFilename(file.name)}`;
  const pathname = `${folder}/${filename}`;
  const contentType = file.type || (getFileExtension(file.name) === "pdf" ? "application/pdf" : "application/octet-stream");

  if (isBlobConfigured()) {
    const options: Parameters<typeof put>[2] = {
      access: "public",
      addRandomSuffix: false,
      contentType,
    };
    if (BLOB_TOKEN) options.token = BLOB_TOKEN;
    const blob = await put(pathname, file, options);
    return blob.url;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Stockage de fichiers non configuré sur ce déploiement (BLOB_READ_WRITE_TOKEN manquant)."
    );
  }

  const uploadDir = join(process.cwd(), "public", "uploads", folder);
  await mkdir(uploadDir, { recursive: true });
  await writeFile(join(uploadDir, filename), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${folder}/${filename}`;
}

export async function deleteUpload(url: string | null | undefined) {
  if (!url) return;
  if (url.startsWith("/uploads/")) {
    try {
      await unlink(join(process.cwd(), "public", url));
    } catch {
      // ignore missing local file
    }
    return;
  }
  if (BLOB_TOKEN && isManagedUploadUrl(url)) {
    try {
      await del(url, { token: BLOB_TOKEN });
    } catch {
      // ignore missing blob
    }
  }
}
