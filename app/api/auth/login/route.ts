import { NextRequest, NextResponse } from "next/server"
import { getAdminClient } from "@/lib/supabase/admin"
import { setSession } from "@/lib/auth"

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json()
    if (!username || !password) return NextResponse.json({ error: "Username/password wajib diisi" }, { status: 400 })
    const db = getAdminClient()
    const { data, error } = await db.rpc("verify_login", { p_nik: String(username).trim(), p_password: String(password) })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    const user = data?.[0]
    if (!user) return NextResponse.json({ error: "Username atau password salah." }, { status: 401 })
    setSession({ id: Number(user.id), nik: user.nik, name: user.name, role: user.role })
    return NextResponse.json({ ok: true, user: { nik: user.nik, name: user.name, role: user.role } })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Gagal login" }, { status: 500 })
  }
}
