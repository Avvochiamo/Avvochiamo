import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

// Controllo ottimistico basato solo sul cookie (nessun accesso al
// database qui, per restare leggero su ogni richiesta). Il controllo
// autorevole per ruolo avviene comunque in ogni pagina/server action
// tramite requireSession(), come raccomandato dalla guida Next.js
// sull'autenticazione: il Proxy da solo non basta a proteggere i dati.
const ADMIN_ROUTES = ["/admin"];
const LAWYER_ROUTES = ["/lawyer/dashboard"];
const AUTH_ROUTES = ["/login", "/registrati"];

async function readRole(request: NextRequest) {
  const token = request.cookies.get("session")?.value;
  const secret = process.env.SESSION_SECRET;
  if (!token || !secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
    });
    return payload.role as string | undefined;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const role = await readRole(request);

  const isAdminRoute = ADMIN_ROUTES.some((p) => pathname.startsWith(p));
  const isLawyerRoute = LAWYER_ROUTES.some((p) => pathname.startsWith(p));
  const isAuthRoute = AUTH_ROUTES.some((p) => pathname.startsWith(p));

  if (isAdminRoute && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isLawyerRoute && role !== "LAWYER") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isAuthRoute && role) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
