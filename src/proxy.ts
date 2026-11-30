import { NextResponse, type NextRequest } from "next/server";
import { hasSessionCookie } from "@/infrastructure/auth/session-cookie";
import { isPublicPath, loginPathFor } from "@/lib/routes";

// Pengecekan optimistis (hanya cookie). Sesi divalidasi ke database oleh layout (app)
// dan setiap server action lewat getRequestContext().
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isPublicPath(pathname) || hasSessionCookie(request)) {
    return NextResponse.next();
  }
  return NextResponse.redirect(
    new URL(loginPathFor(pathname + search), request.url),
  );
}

export const config = {
  // Tidak berjalan untuk API, aset Next.js, dan file statis (yang punya ekstensi).
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
