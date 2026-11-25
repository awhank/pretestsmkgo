"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { canAttempt, sessionLabel, formatWaktu, AppSettings, TestKey, DEFAULT_SETTINGS } from "@/lib/session"

interface User { id: number; nik: string; name: string }
interface Attempt { testType: TestKey; score: number; completedAt: string }

export default function DashboardClient() {
  const [user, setUser] = useState<User | null>(null)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    fetch("/api/me").then(async (r) => {
      if (!r.ok) { router.push("/login"); return }
      const d = await r.json()
      setUser(d.user)
      setAttempts(d.attempts || [])
      setSettings(d.settings || DEFAULT_SETTINGS)
      setLoading(false)
    }).catch(() => router.push("/login"))
  }, [router])

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center text-gray-500">Memuat...</div>

  const pre = attempts.find((a) => a.testType === "pre_test")
  const post = attempts.find((a) => a.testType === "post_test")
  const preOpen = canAttempt(user.nik, "pre_test", !!pre, settings)
  const postOpen = !!pre && canAttempt(user.nik, "post_test", !!post, settings)

  const logout = async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/"); router.refresh() }

  const Card = ({ title, attempt, open, reason, href, keyName }: { title: string; attempt?: Attempt; open: boolean; reason: string; href: string; keyName: "pre" | "post" }) => {
    const s = settings[keyName]
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6">
        <div className="flex justify-between items-start mb-4 gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            <p className="text-gray-500 text-sm">30 soal pilihan ganda, 60 menit</p>
          </div>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shrink-0 ${attempt ? "bg-green-500" : "bg-gray-300"}`}>{attempt ? "✓" : "?"}</div>
        </div>
        <div className="text-sm text-gray-600 space-y-1 mb-4">
          <p>Status: <span className={open ? "text-green-600 font-medium" : "text-amber-600 font-medium"}>{reason}</span></p>
          <p>Mulai: {formatWaktu(s.startAt)}</p>
          <p>Selesai: {formatWaktu(s.endAt)}</p>
          {attempt && <p>Skor: <span className="font-bold text-green-600">{attempt.score}</span> · {new Date(attempt.completedAt).toLocaleDateString("id-ID")}</p>}
        </div>
        <button onClick={() => router.push(href)} disabled={!open} className={`w-full py-3 rounded-lg font-semibold transition ${open ? "bg-indigo-600 text-white hover:bg-indigo-700" : "bg-gray-200 text-gray-500 cursor-not-allowed"}`}>
          {open ? (attempt ? `Ulangi ${title}` : `Mulai ${title}`) : "Sesi Tidak Tersedia"}
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-indigo-600 px-4 sm:px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <div className="text-white font-bold text-lg sm:text-xl">📝 Ujian Pre-Test &amp; Post-Test</div>
          <div className="flex items-center gap-3 text-indigo-100">
            <span className="text-sm truncate">{user.name}</span>
            <button onClick={logout} className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm">Keluar</button>
          </div>
        </div>
      </nav>
      <div className="max-w-6xl mx-auto py-6 sm:py-8 px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600">Selamat datang, {user.name}</p>
          </div>
          {attempts.length > 0 && <button onClick={() => router.push(`/result/${user.nik}`)} className="bg-white text-indigo-600 px-4 py-2 rounded-lg border border-indigo-200 text-sm font-medium hover:bg-indigo-50 w-full sm:w-auto">Lihat Hasil</button>}
        </div>
        <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
          <Card title="Pre-Test" attempt={pre} open={preOpen} href="/test/pre" keyName="pre"
            reason={!settings.pre.enabled || !settings.pre.startAt ? sessionLabel(settings.pre) : preOpen ? "Sesi terbuka" : pre && !settings.allowRepeat[user.nik]?.pre ? "Sudah dikerjakan, menunggu izin ulang admin" : sessionLabel(settings.pre)} />
          <Card title="Post-Test" attempt={post} open={postOpen} href="/test/post" keyName="post"
            reason={!pre ? "Selesaikan Pre-Test terlebih dahulu" : !settings.post.enabled || !settings.post.startAt ? sessionLabel(settings.post) : postOpen ? "Sesi terbuka" : post && !settings.allowRepeat[user.nik]?.post ? "Sudah dikerjakan, menunggu izin ulang admin" : sessionLabel(settings.post)} />
        </div>
        <div className="mt-6 bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Panduan Ujian</h2>
          <ul className="list-disc list-inside text-gray-600 space-y-2 text-sm sm:text-base">
            <li>30 soal pilihan ganda (A, B, C, D), waktu 60 menit per ujian.</li>
            <li>Sesi hanya aktif sesuai jadwal yang ditentukan admin.</li>
            <li>Semua soal harus dijawab sebelum tombol selesai dapat diklik.</li>
            <li>Ujian hanya bisa diulang jika admin memberi izin ulang.</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
