import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getAdminClient } from "@/lib/supabase/admin"

export async function GET(req: NextRequest) {
  const user = getSession()
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const bankId = req.nextUrl.searchParams.get("bankId")
  const db = getAdminClient()
  let q = db.from("questions").select("bank_id,question_no,cluster,unit,question,options,correct_answer").order("bank_id").order("question_no")
  if (bankId) q = q.eq("bank_id", bankId)
  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ questions: (data || []).map((x: any) => ({ bankId: x.bank_id, id: x.question_no, cluster: x.cluster, unit: x.unit, question: x.question, options: x.options, correct_answer: x.correct_answer })) })
}
