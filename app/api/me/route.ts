import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getAdminClient } from "@/lib/supabase/admin"
import { getSettings } from "@/lib/db"

export async function GET() {
  const user = getSession()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const db = getAdminClient()
  const settings = await getSettings()
  if (user.role === "admin") {
    return NextResponse.json({ user, settings })
  }
  const { data: attempts, error } = await db.from("results").select("test_type,score,question_bank_id,completed_at,answers(question_no,chosen)").eq("participant_id", user.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const mapped = (attempts || []).map((a: any) => ({
    testType: a.test_type, score: a.score, questionBankId: a.question_bank_id, completedAt: a.completed_at,
    answers: Object.fromEntries((a.answers || []).map((x: any) => [x.question_no, x.chosen])),
  }))
  const bankIds = Array.from(new Set(mapped.map((a: any) => a.questionBankId).filter(Boolean)))
  let banks: any[] = []
  if (bankIds.length) {
    const { data: qs } = await db.from("questions").select("bank_id,question_no,question,options,correct_answer").in("bank_id", bankIds).order("question_no")
    banks = qs || []
  }
  return NextResponse.json({ user, settings, attempts: mapped, bankQuestions: banks.map((q: any) => ({ bankId: q.bank_id, id: q.question_no, question: q.question, options: q.options, correct_answer: q.correct_answer })) })
}
