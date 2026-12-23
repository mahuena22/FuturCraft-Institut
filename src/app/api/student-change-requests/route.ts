import { NextRequest, NextResponse } from "next/server";
import { getStudentSession } from "@/lib/student-auth";
import {
  createStudentChangeRequest,
  getStudentChangeRequests,
} from "@/lib/data-service";

export async function GET() {
  const studentId = await getStudentSession();
  if (!studentId) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  try {
    return NextResponse.json(await getStudentChangeRequests(studentId));
  } catch (error) {
    console.error("GET /api/student-change-requests error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const studentId = await getStudentSession();
  if (!studentId) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  try {
    const body = await req.json().catch(() => ({}));
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    const changes: Record<string, unknown> = {};
    for (const field of ["firstName", "lastName", "phone", "whatsapp", "email", "city", "address"]) {
      if (body[field] !== undefined) changes[field] = String(body[field] || "").trim();
    }
    const paymentNote = typeof body.paymentNote === "string" ? body.paymentNote.trim() : "";

    const request = await createStudentChangeRequest({
      studentId,
      changes,
      paymentNote,
    });
    return NextResponse.json(
      {
        success: true,
        request,
        message: "Demande envoyée à l'administration. Elle sera appliquée après validation.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/student-change-requests error:", error);
    if (error instanceof Error && error.message === "Aucune modification demandée") {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.message.includes("déjà en attente")) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
