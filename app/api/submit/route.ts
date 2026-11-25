import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getAdminClient } from "@/lib/supabase/admin"
import { getSettings, isSessionOpen } from "@/lib/db"

export async function POST(req: NextRequest) {
  try {
    const user = getSession()
    if (!user || user.role !== "participant") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const { testType, answers } = await req.json()
    if (testType !== "pre_test" && testType !== "post_test") return NextResponse.json({ error: "testType invalid" }, { status: 400 })
    if (!answers || typeof answers !== "object") return NextResponse.json({ error: "Jawaban tidak valid" }, { status: 400 })

    const db = getAdminClient()
    const settings = await getSettings()
    const key = testType === "pre_test" ? "pre" : "post"
    const { data: prev } = await db.from("results").select("id,test_type").eq("participant_id", user.id)
    const has = (prev || []).some((r: any) => r.test_type === testType)
    const hasPre = (prev || []).some((r: any) => r.test_type === "pre_test")
    const allowedRepeat = !!settings.allowRepeat[user.nik]?.[key]
    if (testType === "post_test" && !hasPre) return NextResponse.json({ error: "Pre-Test belum selesai" }, { status: 403 })
    if (!isSessionOpen(settings[key])) return NextResponse.json({ error: "Sesi tidak tersedia" }, { status: 403 })
    if (has && !allowedRepeat) return NextResponse.json({ error: "Ujian sudah dikerjakan" }, { status: 403 })

    const bankId = settings.questionBank[key]
    const { data: qs, error: qe } = await db.from("questions").select("question_no,correct_answer").eq("bank_id", bankId).order("question_no")
    if (qe || !qs?.length) return NextResponse.json({ error: "Bank soal tidak ditemukan" }, { status: 500 })

    const ans = answers as Record<string, string>
    const missing = qs.filter((q: any) => !["A", "B", "C", "D"].includes(ans[String(q.question_no)] || ans[q.question_no])).map((q: any) => q.question_no)
    if (missing.length) return NextResponse.json({ error: `Masih ada soal belum terjawab: ${missing.slice(0, 8).join(", ")}` }, { status: 400 })

    let correct = 0
    for (const q of qs as any[]) if (ans[String(q.question_no)] === q.correct_answer || ans[q.question_no] === q.correct_answer) correct++
    const score = Math.round((correct / qs.length) * 100)

    const existing = (prev || []).find((r: any) => r.test_type === testType)
    let resultId = existing?.id
    if (resultId) {
      const { error: ue } = await db.from("results").update({ score, question_bank_id: bankId, completed_at: new Date().toISOString() }).eq("id", resultId)
      if (ue) return NextResponse.json({ error: ue.message }, { status: 500 })
      await db.from("answers").delete().eq("result_id", resultId)
    } else {
      const { data: ins, error: ie } = await db.from("results").insert({ participant_id: user.id, test_type: testType, score, question_bank_id: bankId, completed_at: new Date().toISOString() }).select("id").single()
      if (ie || !ins) return NextResponse.json({ error: ie?.message || "Gagal simpan hasil" }, { status: 500 })
      resultId = ins.id
    }
    const rows = (qs as any[]).map((q) => ({ result_id: resultId, question_no: q.question_no, chosen: ans[String(q.question_no)] || ans[q.question_no] }))
    const { error: ae } = await db.from("answers").insert(rows)
    if (ae) return NextResponse.json({ error: ae.message }, { status: 500 })

    return NextResponse.json({ ok: true, score, correct, total: qs.length })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Gagal menyimpan hasil" }, { status: 500 })
  }
}
