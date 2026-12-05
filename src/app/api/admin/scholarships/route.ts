import { NextRequest, NextResponse } from "next/server";
import { requireAuth, getAdminName } from "@/lib/auth";
import { getScholarshipRequests, validateScholarship, refuseScholarship, applyScholarshipDirectly } from "@/lib/data-service";
import { logAudit } from "@/lib/audit";
import { BOURSE_POUR_ELLES_PAYABLE } from "@/lib/scholarship-math";

export async function GET() {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const rows = await getScholarshipRequests();
    return NextResponse.json(rows);
  } catch (error) {
    console.error("GET /api/admin/scholarships error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    const { studentId, action, payableAmount, note } = body;
    if (!studentId || !["validate", "refuse", "apply"].includes(action)) {
      return NextResponse.json({ error: "studentId et action (validate|refuse|apply) requis" }, { status: 400 });
    }

    const amount = Number.isFinite(Number(payableAmount)) && Number(payableAmount) > 0
      ? Math.round(Number(payableAmount))
      : BOURSE_POUR_ELLES_PAYABLE;

    if (action === "validate") {
      const student = await validateScholarship({
        studentId: Number(studentId),
        adminName: getAdminName(),
        payableAmount: amount,
        adminNote: typeof note === "string" ? note.trim() : undefined,
      });
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
      void logAudit({ actor: getAdminName(), action: "validate_scholarship", targetType: "student", targetId: studentId, details: `Bourse Pour Elles — ${amount} FCFA${note ? " — " + note : ""}`, ip });
      return NextResponse.json({ success: true, student });
    }

    if (action === "apply") {
      const student = await applyScholarshipDirectly({
        studentId: Number(studentId),
        adminName: getAdminName(),
        payableAmount: amount,
        adminNote: typeof note === "string" ? note.trim() : undefined,
      });
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
      void logAudit({ actor: getAdminName(), action: "apply_reduction", targetType: "student", targetId: studentId, details: `Bourse Pour Elles — ${amount} FCFA${note ? " — " + note : ""}`, ip });
      return NextResponse.json({ success: true, student });
    }

    const student = await refuseScholarship({
      studentId: Number(studentId),
      adminName: getAdminName(),
      adminNote: typeof note === "string" ? note.trim() : undefined,
    });
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    void logAudit({ actor: getAdminName(), action: "refuse_scholarship", targetType: "student", targetId: studentId, details: note || undefined, ip });
    return NextResponse.json({ success: true, student });
  } catch (error: any) {
    console.error("PATCH /api/admin/scholarships error:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
