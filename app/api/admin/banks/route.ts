import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getAdminClient } from "@/lib/supabase/admin"

export async function GET() {
  const user = getSession()
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const db = getAdminClient()
  const { data, error } = await db.from("question_banks").select("id,label,description").order("id")
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ banks: data || [] })
}
