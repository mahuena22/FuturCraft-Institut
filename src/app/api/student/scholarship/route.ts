import { NextRequest, NextResponse } from "next/server";
import { getStudentSession } from "@/lib/student-auth";
import { declareScholarship } from "@/lib/data-service";
import { storeUpload, deleteUpload } from "@/lib/uploads";
import { db } from "@/db";
import { students } from "@/db/schema";
import { BOURSE_POUR_ELLES_LABEL } from "@/lib/scholarship-math";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  const studentId = await getStudentSession();
  if (!studentId) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  try {
    const contentType = req.headers.get("content-type") || "";
    let scholarshipType = "";
    let scholarshipProvider = "";
    let justificationFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      scholarshipType = String(fd.get("scholarshipType") || "").trim();
      scholarshipProvider = String(fd.get("scholarshipProvider") || "").trim();
      const f = fd.get("justification");
      if (f instanceof File && f.size > 0) justificationFile = f;
    } else {
      const body = await req.json().catch(() => ({}));
      scholarshipType = String(body.scholarshipType || "").trim();
      scholarshipProvider = String(body.scholarshipProvider || "").trim();
    }

    const type = scholarshipType || BOURSE_POUR_ELLES_LABEL;

    let justificationUrl: string | null = null;
    if (justificationFile) {
      const ext = (justificationFile.name.split(".").pop() || "").toLowerCase();
      const allowed = ["jpg", "jpeg", "png", "webp", "pdf"];
      if (!allowed.includes(ext)) {
        return NextResponse.json({ error: "Justificatif : JPG, PNG, WebP ou PDF attendu" }, { status: 400 });
      }
      if (justificationFile.size > 6 * 1024 * 1024) {
        return NextResponse.json({ error: "Justificatif trop volumineux (max 6 Mo)" }, { status: 400 });
      }
      const [existing] = await db.select().from(students).where(eq(students.id, studentId));
      const safeKey = (existing?.studentNumber || `student-${studentId}`).replace(/[^a-zA-Z0-9-]/g, "").toLowerCase();
      justificationUrl = await storeUpload(justificationFile, "students", `${safeKey}-bourse`);
    }

    const updated = await declareScholarship({
      studentId,
      scholarshipType: type,
      scholarshipProvider: scholarshipProvider || undefined,
      justificationUrl,
    });

    return NextResponse.json({ success: true, student: updated });
  } catch (error: any) {
    console.error("POST /api/student/scholarship error:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur lors de la déclaration de la bourse" },
      { status: 500 }
    );
  }
}

// Allow deleting the justification file when re-declaring
export async function DELETE(req: NextRequest) {
  const studentId = await getStudentSession();
  if (!studentId) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  try {
    const [existing] = await db.select().from(students).where(eq(students.id, studentId));
    if (existing?.scholarshipJustificationUrl) {
      await deleteUpload(existing.scholarshipJustificationUrl);
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/student/scholarship error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
