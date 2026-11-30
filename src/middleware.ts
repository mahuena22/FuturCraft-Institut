import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ADMIN_COOKIE = "fc_admin_session";
const STUDENT_COOKIE = "fc_student_session";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin routes protection
  if (pathname.startsWith("/admin") && pathname !== "/admin") {
    // Allow the admin login page itself
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    // Check if it's the login page (rendered by AdminPage when not authenticated)
    // We allow access to /admin (shows login form) but protect API routes
    if (pathname.startsWith("/api/admin/")) {
      const token = request.cookies.get(ADMIN_COOKIE)?.value;
      if (!token) {
        return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
      }
    }
  }

  // Student space protection
  if (pathname.startsWith("/espace-etudiant") && pathname !== "/espace-etudiant/connexion") {
    const token = request.cookies.get(STUDENT_COOKIE)?.value;
    if (!token) {
      const url = request.nextUrl.clone();
      url.pathname = "/espace-etudiant/connexion";
      url.searchParams.set("redirect", pathname);
      return NextResponse.redirect(url);
    }
  }

  // Student API protection
  if (pathname.startsWith("/api/student") && pathname !== "/api/student-login" && pathname !== "/api/student-logout") {
    const token = request.cookies.get(STUDENT_COOKIE)?.value;
    if (!token) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/espace-etudiant/:path*", "/api/admin/:path*", "/api/student/:path*", "/api/student-me", "/api/student-upload", "/api/student-login", "/api/student-logout"],
};
