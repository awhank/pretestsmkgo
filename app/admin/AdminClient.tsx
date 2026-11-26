"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { AppSettings, DEFAULT_SETTINGS, formatWaktu } from "@/lib/session"

interface User { nik: string; name: string }
interface Bank { id: string; label: string }
interface Attempt { testType: string; score: number; answers?: Record<number, string>; questionBankId?: string; bankLabel?: string; completedAt: string }
interface Row { no: number; nik: string; name: string; pre?: Attempt; post?: Attempt; preScore: number | string; postScore: number | string; keterangan: string }

function download(name: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url)
}

export default function AdminClient() {
  const [user, setUser] = useState<User | null>(null)
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [banks, setBanks] = useState<Bank[]>([])
  const [report, setReport] = useState<Row[]>([])
  const [savedMsg, setSavedMsg] = useState("")
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  const load = async () => {
    const [me, rep, bks] = await Promise.all([fetch("/api/me"), fetch("/api/admin/report"), fetch("/api/admin/banks")])
    if (!me.ok) { router.push("/login"); return }
    const md = await me.json()
    if (md.user.role !== "admin") { router.push("/login"); return }
    setUser(md.user)
    setSettings(md.settings || DEFAULT_SETTINGS)
    setReport((await rep.json()).report || [])
    setBanks((await bks.json()).banks || [])
    setLoading(false)
  }

  useEffect(() => { load().catch(() => router.push("/login")) }, []) // eslint-disable-line

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center text-gray-500">Memuat...</div>

  const completedCount = report.filter((r) => r.post).length
  const avg = completedCount ? report.reduce((s, r) => s + (Number(r.postScore) || 0), 0) / completedCount : 0

  const updateSession = (key: "pre" | "post", field: "enabled" | "startAt" | "endAt", value: string | boolean) => setSettings((s) => ({ ...s, [key]: { ...s[key], [field]: value } }))
  const setBank = (key: "pre" | "post", value: string) => setSettings((s) => ({ ...s, questionBank: { ...s.questionBank, [key]: value } }))
  const save = async () => {
    setSavedMsg("")
    const res = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ settings }) })
    setSavedMsg(res.ok ? "Pengaturan tersimpan." : "Gagal menyimpan.")
    setTimeout(() => setSavedMsg(""), 2000)
  }
  const toggleRepeat = (nik: string, key: "pre" | "post") => setSettings((s) => { const cur = s.allowRepeat[nik]?.[key] ?? false; return { ...s, allowRepeat: { ...s.allowRepeat, [nik]: { ...s.allowRepeat[nik], [key]: !cur } } } })

  const exportRekap = () => {
    const rows = [["No", "NIK", "Nama Peserta", "Nilai Pre Test", "Nilai Post Tes", "Keterangan"], ...report.map((r) => [r.no, r.nik, r.name, r.preScore, r.postScore, r.keterangan])]
    download("laporan-nilai-akhir.csv", rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n"))
  }

  const exportDetail = async () => {
    const qRes = await fetch("/api/admin/questions")
    const { questions } = await qRes.json()
    const byBank: Record<string, any[]> = {}
    for (const q of questions || []) (byBank[q.bankId] ||= []).push(q)
    const header = ["NIK", "Nama", "Tes", "Bank Soal", "Nilai", "Waktu Selesai", "No Soal", "Pertanyaan", "Jawaban", "Kunci", "Benar"]
    const rows = report.flatMap((r) => (["pre_test", "post_test"] as const).flatMap((tt) => {
      const a = tt === "pre_test" ? r.pre : r.post
      if (!a) return []
      const qs = byBank[a.questionBankId || ""] || []
      return qs.map((q: any) => {
        const v = a.answers?.[q.id] ?? ""
        return [r.nik, r.name, tt === "pre_test" ? "Pre-Test" : "Post-Test", a.bankLabel || a.questionBankId, a.score, a.completedAt, q.id, q.question, v, q.correct_answer, v === q.correct_answer ? "Benar" : "Salah"]
      })
    }))
    download("laporan-detail-jawaban.csv", [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n"))
  }

  const SessionForm = ({ label, k }: { label: string; k: "pre" | "post" }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4 gap-3">
        <h3 className="font-bold text-gray-900">{label}</h3>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings[k].enabled} onChange={(e) => updateSession(k, "enabled", e.target.checked)} className="w-4 h-4" />Aktifkan</label>
      </div>
      <label className="text-sm text-gray-600 block mb-3">Bank Soal
        <select value={settings.questionBank[k]} onChange={(e) => setBank(k, e.target.value)} className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 bg-white">
          {banks.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm text-gray-700 mb-3">
        <input type="checkbox" checked={!!settings.shuffle?.[k]} onChange={(e) => setSettings((s) => ({ ...s, shuffle: { ...s.shuffle, [k]: e.target.checked } }))} className="w-4 h-4" />
        Acak urutan soal
      </label>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm text-gray-600">Mulai<input type="datetime-local" value={settings[k].startAt} onChange={(e) => updateSession(k, "startAt", e.target.value)} className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2" /></label>
        <label className="text-sm text-gray-600">Selesai<input type="datetime-local" value={settings[k].endAt} onChange={(e) => updateSession(k, "endAt", e.target.value)} className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2" /></label>
      </div>
      <p className="text-xs text-gray-500 mt-3">Mulai: {formatWaktu(settings[k].startAt)} · Selesai: {formatWaktu(settings[k].endAt)}</p>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-indigo-700 px-4 sm:px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <div className="text-white font-bold text-xl">👑 Admin Panel</div>
          <div className="flex items-center gap-3 text-indigo-100">
            <span className="text-sm">{user.name}</span>
            <button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/"); router.refresh() }} className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm">Keluar</button>
          </div>
        </div>
      </nav>
      <div className="max-w-6xl mx-auto py-6 sm:py-8 px-4 sm:px-6 space-y-6">
        <div><h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Pengaturan Sesi Ujian</h1><p className="text-gray-600 text-sm">Aktifkan sesi, pilih bank soal, dan tentukan jadwal.</p></div>
        <div className="grid md:grid-cols-2 gap-4"><SessionForm label="Pre-Test" k="pre" /><SessionForm label="Post-Test" k="post" /></div>
        <div className="flex items-center gap-3"><button onClick={save} className="bg-indigo-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-indigo-700">Simpan Pengaturan</button>{savedMsg && <span className="text-sm text-green-600">{savedMsg}</span>}</div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Izin Ulang Peserta</h2>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-gray-600 border-b"><th className="py-2 pr-3">NIK</th><th className="py-2 pr-3">Nama</th><th className="py-2 pr-3 text-center">Ulang Pre</th><th className="py-2 text-center">Ulang Post</th></tr></thead>
            <tbody>{report.map((p) => <tr key={p.nik} className="border-b last:border-0"><td className="py-2 pr-3">{p.nik}</td><td className="py-2 pr-3">{p.name}</td><td className="py-2 pr-3 text-center"><input type="checkbox" checked={!!settings.allowRepeat[p.nik]?.pre} onChange={() => toggleRepeat(p.nik, "pre")} /></td><td className="py-2 text-center"><input type="checkbox" checked={!!settings.allowRepeat[p.nik]?.post} onChange={() => toggleRepeat(p.nik, "post")} /></td></tr>)}</tbody></table></div>
          <button onClick={save} className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">Simpan Izin Ulang</button>
        </div>

        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-3">
          <div><h2 className="text-2xl font-bold text-gray-900">Laporan Nilai Akhir</h2><p className="text-gray-600 text-sm">Data dari database Supabase.</p></div>
          <div className="flex flex-wrap gap-2"><button onClick={exportRekap} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">📥 Ekspor Rekap CSV</button><button onClick={exportDetail} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700">📥 Ekspor Detail Jawaban</button></div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-left border-collapse min-w-[720px]"><thead className="bg-indigo-600 text-white"><tr><th className="px-4 sm:px-6 py-3 font-semibold">No</th><th className="px-4 sm:px-6 py-3 font-semibold">NIK</th><th className="px-4 sm:px-6 py-3 font-semibold">Nama Peserta</th><th className="px-4 sm:px-6 py-3 font-semibold text-center">Nilai Pre Test</th><th className="px-4 sm:px-6 py-3 font-semibold text-center">Nilai Post Tes</th><th className="px-4 sm:px-6 py-3 font-semibold text-center">Keterangan</th></tr></thead>
          <tbody className="divide-y divide-gray-100">{report.map((row) => <tr key={row.nik} className="hover:bg-gray-50"><td className="px-4 sm:px-6 py-3 text-sm text-gray-600">{row.no}</td><td className="px-4 sm:px-6 py-3 text-sm font-medium">{row.nik}</td><td className="px-4 sm:px-6 py-3 text-sm">{row.name}</td><td className="px-4 sm:px-6 py-3 text-sm text-center">{row.preScore}</td><td className="px-4 sm:px-6 py-3 text-sm text-center">{row.postScore}</td><td className="px-4 sm:px-6 py-3 text-sm text-center"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${row.keterangan === "Lulus" ? "bg-green-100 text-green-700" : row.keterangan === "Perlu Bimbingan" ? "bg-yellow-100 text-yellow-700" : row.keterangan === "Tidak Ada Perbaikan" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-500"}`}>{row.keterangan}</span></td></tr>)}</tbody></table></div></div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100"><div className="text-2xl font-bold text-indigo-600">{report.length}</div><div className="text-sm text-gray-500 mt-1">Total Peserta</div></div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100"><div className="text-2xl font-bold text-indigo-600">{completedCount}</div><div className="text-sm text-gray-500 mt-1">Selesai Post-Test</div></div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100"><div className="text-2xl font-bold text-indigo-600">{avg.toFixed(1)}</div><div className="text-sm text-gray-500 mt-1">Rata-rata Nilai Post-Test</div></div>
        </div>
      </div>
    </div>
  )
}
