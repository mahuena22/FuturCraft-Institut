import { NextRequest } from "next/server";
import { getStudentSession } from "@/lib/student-auth";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const studentId = await getStudentSession();
  if (!studentId) {
    return new Response("Non autorisé", { status: 401 });
  }

  const encoder = new TextEncoder();
  let lastCount = 0;
  let closed = false;

  const stream = new ReadableStream({
    async start(controller) {
      // Send initial unread count
      try {
        const rows = await db
          .select()
          .from(notifications)
          .where(eq(notifications.studentId, studentId))
          .orderBy(desc(notifications.createdAt));
        const unread = rows.filter((n) => !n.isRead).length;
        lastCount = unread;
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "init", unread, latest: rows[0] || null })}\n\n`));
      } catch (e) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "error" })}\n\n`));
      }

      // Poll every 10s for new notifications
      const interval = setInterval(async () => {
        if (closed) return;
        try {
          const rows = await db
            .select()
            .from(notifications)
            .where(eq(notifications.studentId, studentId))
            .orderBy(desc(notifications.createdAt));
          const unread = rows.filter((n) => !n.isRead).length;
          if (unread !== lastCount || rows.length > 0) {
            lastCount = unread;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "update", unread, latest: rows[0] || null })}\n\n`));
          }
        } catch {
          // ignore
        }
      }, 10000);

      req.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(interval);
        try { controller.close(); } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
