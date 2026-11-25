"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

interface User { id: number; nik: string; name: string }
interface Attempt { testType: string; score: number; answers?: Record<number, string>; questionBankId?: string; completedAt: string }
interface BQ { bankId: string; id: number; question: string; options: { A: string; B: string; C: string; D: string }; correct_answer: string }

export default function ResultClient() {
  const [user, setUser] = useState<User | null>(null)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [bankQuestions, setBankQuestions] = useState<BQ[]>([])
  const [selectedTest, setSelectedTest] = useState<string>("pre_test")
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    fetch("/api/me").then(async (r) => {
      if (!r.ok) { router.push("/login"); return }
      const d = await r.json()
      setUser(d.user)
      setAttempts(d.attempts || [])
      setBankQuestions(d.bankQuestions || [])
      setLoading(false)
    }).catch(() => router.push("/login"))
  }, [router])

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center text-gray-500">Memuat...</div>

  const attempt = attempts.find((a) => a.testType === selectedTest)
  const questions = bankQuestions.filter((q) => q.bankId === attempt?.questionBankId)
  const answerKey = Object.fromEntries(questions.map((q) => [q.id, q.correct_answer]))
  const testLabel = selectedTest === "pre_test" ? "Pre-Test" : "Post-Test"

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-indigo-600 px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center gap-3">
          <button onClick={() => router.push("/dashboard")} className="text-indigo-100 hover:text-white text-sm font-medium">← Dashboard</button>
          <div className="text-white font-bold text-base sm:text-lg">Hasil Ujian</div>
        </div>
      </nav>
      <div className="max-w-4xl mx-auto py-6 sm:py-8 px-4 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Hasil {testLabel}</h1>
          <p className="text-gray-600">Peserta: {user.name} ({user.nik})</p>
        </div>
        <div className="flex gap-4 mb-8">
          {(["pre_test", "post_test"] as const).map((tt) => (
            <button key={tt} onClick={() => setSelectedTest(tt)} className={`px-4 py-2 rounded-lg text-sm font-medium transition ${selectedTest === tt ? "bg-indigo-600 text-white" : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"}`}>
              {tt === "pre_test" ? "Pre-Test" : "Post-Test"}
            </button>
          ))}
        </div>
        {attempt ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
            <div className="flex justify-between items-center mb-6 gap-4">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">{attempt.score}</h2>
                <p className="text-gray-600">Skor Akhir</p>
              </div>
              <div className="text-right text-sm text-gray-500">
                <p>{new Date(attempt.completedAt).toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
                <p className="mt-1">{attempt.questionBankId}</p>
              </div>
            </div>
            <div className="bg-indigo-50 p-6 rounded-xl mb-6">
              <div className="text-2xl font-bold text-indigo-600 mb-2">{attempt.score} / 100</div>
              <p className="text-sm text-gray-600">Nilai diperoleh dari {questions.length || 30} soal pilihan ganda</p>
            </div>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
              {questions.map((q) => {
                const answer = attempt.answers?.[q.id]
                const isCorrect = answer === answerKey[q.id]
                return (
                  <div key={q.id} className={`p-3 rounded-lg text-center border ${isCorrect ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
                    <div className="text-xs font-bold text-gray-600 mb-1">Soal {q.id} · Jawaban: {answer ?? "-"} · Kunci: {answerKey[q.id]}</div>
                    <div className={`text-xl font-bold ${isCorrect ? "text-green-600" : "text-red-600"}`}>{isCorrect ? "✓" : "✗"}</div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
            <p className="text-gray-600">Belum ada hasil ujian untuk {testLabel}.</p>
            <button onClick={() => router.push("/dashboard")} className="mt-4 bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700">Kembali ke Dashboard</button>
          </div>
        )}
      </div>
    </div>
  )
}
