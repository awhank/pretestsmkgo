import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getAdminClient } from "@/lib/supabase/admin"

export async function GET() {
  const user = getSession()
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const db = getAdminClient()
  const { data: participants, error: pe } = await db.from("participants").select("id,nik,name").eq("role", "participant").order("id")
  if (pe) return NextResponse.json({ error: pe.message }, { status: 500 })
  const { data: results, error: re } = await db.from("results").select("participant_id,test_type,score,question_bank_id,completed_at,answers(question_no,chosen),question_banks(label)")
  if (re) return NextResponse.json({ error: re.message }, { status: 500 })
  const byP: Record<number, any[]> = {}
  for (const r of results || []) { (byP[r.participant_id] ||= []).push(r) }
  const report = (participants || []).map((p: any, i: number) => {
    const arr = byP[p.id] || []
    const pre = arr.find((a) => a.test_type === "pre_test")
    const post = arr.find((a) => a.test_type === "post_test")
    let keterangan = "-"
    if (post) {
      if (post.score >= 75) keterangan = "Lulus"
      else if (pre && post.score > pre.score) keterangan = "Perlu Bimbingan"
      else keterangan = "Tidak Ada Perbaikan"
    }
    const mapA = (a: any) => a ? ({ testType: a.test_type, score: a.score, questionBankId: a.question_bank_id, bankLabel: a.question_banks?.label || a.question_bank_id, completedAt: a.completed_at, answers: Object.fromEntries((a.answers || []).map((x: any) => [x.question_no, x.chosen])) }) : undefined
    return { no: i + 1, nik: p.nik, name: p.name, pre: mapA(pre), post: mapA(post), preScore: pre?.score ?? "-", postScore: post?.score ?? "-", keterangan }
  })
  return NextResponse.json({ report })
}
