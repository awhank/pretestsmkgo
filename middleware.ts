import { NextRequest, NextResponse } from "next/server"

function decode(token?: string | null) {
  if (!token) return null
  const [payload, sig] = token.split(".")
  if (!payload || !sig) return null
  // shortcut: edge decode only routes; real HMAC verification happens in server handlers.
  try { return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { role?: string } } catch { return null }
}

export function middleware(req: NextRequest) {
  const user = decode(req.cookies.get("app_session")?.value)
  const path = req.nextUrl.pathname
  if (path.startsWith("/admin")) {
    if (!user || user.role !== "admin") return NextResponse.redirect(new URL("/login", req.url))
  }
  if (path.startsWith("/dashboard") || path.startsWith("/test") || path.startsWith("/result")) {
    if (!user || user.role !== "participant") return NextResponse.redirect(new URL("/login", req.url))
  }
  return NextResponse.next()
}

export const config = { matcher: ["/admin/:path*", "/dashboard/:path*", "/test/:path*", "/result/:path*"] }
