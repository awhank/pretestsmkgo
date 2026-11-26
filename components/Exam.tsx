"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

interface User { id: number; nik: string; name: string }
type TestType = "pre" | "post"
type Q = { id: number; question: string; options: { A: string; B: string; C: string; D: string } }

export default function ExamPage({ testType }: { testType: TestType }) {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [questions, setQuestions] = useState<Q[]>([])
  const [bankLabel, setBankLabel] = useState("")
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [timeLeft, setTimeLeft] = useState(3600)
  const [submitted, setSubmitted] = useState(false)
  const [score, setScore] = useState(0)
  const [warning, setWarning] = useState("")
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const testKey = testType === "pre" ? "pre_test" : "post_test"

  useEffect(() => {
    const init = async () => {
      const me = await fetch("/api/me")
      if (!me.ok) { router.push("/login"); return }
      const md = await me.json()
      setUser(md.user)
      const q = await fetch(`/api/questions?testType=${testKey}`)
      if (!q.ok) { router.push("/dashboard"); return }
      const qd = await q.json()
      setQuestions(qd.questions)
      setBankLabel(qd.bank?.label || "")
      const saved = localStorage.getItem(`answers_${testKey}_${md.user.nik}`)
      if (saved) setAnswers(JSON.parse(saved))
      const startKey = `timer_start_${testKey}_${md.user.nik}`
      let start = localStorage.getItem(startKey)
      if (!start) { start = Date.now().toString(); localStorage.setItem(startKey, start) }
      setTimeLeft(Math.max(0, 3600 - Math.floor((Date.now() - parseInt(start)) / 1000)))
      setLoading(false)
    }
    init().catch(() => router.push("/dashboard"))
  }, [router, testKey])

  const doSubmit = async () => {
    if (!user || submitting) return
    setSubmitting(true)
    setWarning("")
    try {
      const res = await fetch("/api/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ testType: testKey, answers }) })
      const d = await res.json()
      if (!res.ok) { setWarning(d.error || "Gagal menyimpan"); setSubmitting(false); return }
      setScore(d.score)
      setSubmitted(true)
      localStorage.removeItem(`answers_${testKey}_${user.nik}`)
      localStorage.removeItem(`timer_start_${testKey}_${user.nik}`)
    } catch {
      setWarning("Gagal menghubungi server.")
    } finally { setSubmitting(false) }
  }

  useEffect(() => {
    if (submitted || loading) return
    if (timeLeft <= 0) { doSubmit(); return }
    const t = setInterval(() => setTimeLeft((p) => (p <= 1 ? 0 : p - 1)), 1000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, loading, timeLeft])

  const handleAnswer = (qid: number, ans: string) => {
    if (!user) return
    const next = { ...answers, [qid]: ans }
    setAnswers(next)
    setWarning("")
    localStorage.setItem(`answers_${testKey}_${user.nik}`, JSON.stringify(next))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (Object.keys(answers).length < questions.length) {
      const missing = questions.map((q, i) => (answers[q.id] ? null : i + 1)).filter(Boolean) as number[]
      setWarning(`Masih ada soal belum terjawab: ${missing.slice(0, 8).join(", ")}${missing.length > 8 ? "..." : ""}`)
      setCurrent(questions.findIndex((q) => !answers[q.id]))
      return
    }
    doSubmit()
  }

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center text-gray-500">Memuat ujian...</div>

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4 py-8">
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg w-full max-w-md text-center border border-gray-100">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center text-green-600 text-4xl mx-auto mb-4">✓</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Ujian Selesai!</h1>
          <p className="text-gray-600 mb-6">Anda telah menyelesaikan {testType === "pre" ? "Pre-Test" : "Post-Test"}</p>
          <div className="bg-indigo-50 p-6 rounded-xl mb-6">
            <div className="text-4xl font-bold text-indigo-600">{score}</div>
            <div className="text-sm text-gray-600 mt-2">dari 100</div>
          </div>
          <button onClick={() => router.push("/dashboard")} className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition">Kembali ke Dashboard</button>
        </div>
      </div>
    )
  }

  const q = questions[current]
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const allAnswered = Object.keys(answers).length === questions.length

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-gray-900">{testType === "pre" ? "Pre-Test" : "Post-Test"}</h1>
            <p className="text-sm text-gray-500">{user.name} · Soal {current + 1}/{questions.length} · {bankLabel}</p>
          </div>
          <div className="sm:text-right">
            <div className={`text-lg font-mono font-bold ${timeLeft < 60 ? "text-red-600" : "text-gray-900"}`}>{String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}</div>
            <div className="text-xs text-gray-500">Waktu tersisa</div>
          </div>
        </div>
      </nav>
      <div className="max-w-4xl mx-auto py-4 sm:py-6 px-4 sm:px-6">
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-2">Soal {current + 1}</h2>
            <p className="text-gray-700 text-base sm:text-lg mb-5">{q.question}</p>
            <div className="space-y-3">
              {(["A", "B", "C", "D"] as const).map((k) => (
                <button key={k} type="button" onClick={() => handleAnswer(q.id, k)} className={`w-full text-left p-3 sm:p-4 rounded-xl border transition ${answers[q.id] === k ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "border-gray-200 bg-white hover:border-indigo-300"}`}>
                  <span className="font-bold text-indigo-600 mr-3">{k}</span>{q.options[k]}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {questions.map((qq, i) => (
              <button key={qq.id} type="button" onClick={() => setCurrent(i)} className={`w-8 h-8 rounded text-xs font-medium ${i === current ? "bg-indigo-600 text-white" : answers[qq.id] ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"}`}>{i + 1}</button>
            ))}
          </div>
          {warning && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">{warning}</div>}
          {!allAnswered && <p className="text-sm text-gray-500">Terjawab {Object.keys(answers).length}/{questions.length}. Semua soal harus dijawab sebelum menyelesaikan ujian.</p>}
          <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
            <div className="flex gap-2">
              <button type="button" onClick={() => setCurrent((p) => Math.max(0, p - 1))} disabled={current === 0} className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 disabled:opacity-50">Sebelumnya</button>
              <button type="button" onClick={() => setCurrent((p) => Math.min(questions.length - 1, p + 1))} disabled={current === questions.length - 1} className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 disabled:opacity-50">Selanjutnya</button>
            </div>
            <button type="submit" disabled={!allAnswered || submitting} className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed">{submitting ? "Menyimpan..." : "Selesaikan Ujian"}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
