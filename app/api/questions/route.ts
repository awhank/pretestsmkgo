import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getAdminClient } from "@/lib/supabase/admin"
import { getSettings, isSessionOpen } from "@/lib/db"

export async function GET(req: NextRequest) {
  const user = getSession()
  if (!user || user.role !== "participant") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const testType = req.nextUrl.searchParams.get("testType")
  if (testType !== "pre_test" && testType !== "post_test") return NextResponse.json({ error: "testType invalid" }, { status: 400 })
  const db = getAdminClient()
  const settings = await getSettings()
  const key = testType === "pre_test" ? "pre" : "post"
  const { data: attempts } = await db.from("results").select("test_type").eq("participant_id", user.id)
  const has = (attempts || []).some((a: any) => a.test_type === testType)
  const hasPre = (attempts || []).some((a: any) => a.test_type === "pre_test")
  const allowedRepeat = !!settings.allowRepeat[user.nik]?.[key]
  if (testType === "post_test" && !hasPre) return NextResponse.json({ error: "Pre-Test belum selesai" }, { status: 403 })
  if (!isSessionOpen(settings[key]) || (has && !allowedRepeat)) return NextResponse.json({ error: "Sesi tidak tersedia" }, { status: 403 })
  const bankId = settings.questionBank[key]
  const { data: bank, error: be } = await db.from("question_banks").select("id,label,description").eq("id", bankId).single()
  if (be || !bank) return NextResponse.json({ error: "Bank soal tidak ditemukan" }, { status: 500 })
  const { data: questions, error: qe } = await db.from("questions").select("question_no,cluster,unit,question,options").eq("bank_id", bankId).order("question_no")
  if (qe) return NextResponse.json({ error: qe.message }, { status: 500 })
  return NextResponse.json({
    bank,
    questions: (questions || []).map((q: any) => ({ id: q.question_no, cluster: q.cluster, unit: q.unit, question: q.question, options: q.options })),
  })
}
