import { createHmac, timingSafeEqual } from "crypto"
import { cookies } from "next/headers"

export type SessionUser = { id: number; nik: string; name: string; role: "participant" | "admin" }

const COOKIE = "app_session"
const secret = () => process.env.APP_SECRET || "dev-secret-change-me"

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("hex")
}

export function encodeSession(user: SessionUser) {
  const payload = Buffer.from(JSON.stringify(user)).toString("base64url")
  return `${payload}.${sign(payload)}`
}

export function decodeSession(token?: string | null): SessionUser | null {
  if (!token) return null
  const [payload, sig] = token.split(".")
  if (!payload || !sig) return null
  const expected = sign(payload)
  try {
    const a = Buffer.from(sig), b = Buffer.from(expected)
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null
    return JSON.parse(Buffer.from(payload, "base64url").toString()) as SessionUser
  } catch { return null }
}

export function getSession(): SessionUser | null {
  return decodeSession(cookies().get(COOKIE)?.value)
}

export function setSession(user: SessionUser) {
  cookies().set(COOKIE, encodeSession(user), { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" })
}

export function clearSession() {
  cookies().set(COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 })
}
