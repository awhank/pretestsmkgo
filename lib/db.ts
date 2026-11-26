import { getAdminClient } from "./supabase/admin"

export type TestKey = "pre_test" | "post_test"

export type SessionSetting = { enabled: boolean; startAt: string; endAt: string }

export type AppSettings = {
  pre: SessionSetting
  post: SessionSetting
  questionBank: { pre: string; post: string }
  shuffle: { pre: boolean; post: boolean }
  allowRepeat: Record<string, { pre?: boolean; post?: boolean }>
}

const toIsoLocalInput = (v?: string | null) => {
  if (!v) return ""
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return ""
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export async function getSettings(): Promise<AppSettings> {
  const db = getAdminClient()
  const { data: s, error } = await db.from("app_settings").select("*").eq("id", 1).single()
  if (error || !s) throw error || new Error("Settings not found")
  const { data: perms } = await db.from("repeat_permissions").select("allowed,test_type,participants!inner(nik)").eq("allowed", true)
  const allowRepeat: AppSettings["allowRepeat"] = {}
  for (const p of perms || []) {
    const nik = (p as any).participants?.nik as string
    if (!nik) continue
    allowRepeat[nik] = allowRepeat[nik] || {}
    allowRepeat[nik][p.test_type === "pre_test" ? "pre" : "post"] = true
  }
  return {
    pre: { enabled: !!s.pre_enabled, startAt: toIsoLocalInput(s.pre_start_at), endAt: toIsoLocalInput(s.pre_end_at) },
    post: { enabled: !!s.post_enabled, startAt: toIsoLocalInput(s.post_start_at), endAt: toIsoLocalInput(s.post_end_at) },
    questionBank: { pre: s.pre_bank_id, post: s.post_bank_id },
    shuffle: { pre: !!s.pre_shuffle, post: !!s.post_shuffle },
    allowRepeat,
  }
}

export async function saveSettings(settings: AppSettings) {
  const db = getAdminClient()
  const toDb = (v: string) => (v ? new Date(v).toISOString() : null)
  const { error } = await db.from("app_settings").upsert({
    id: 1,
    pre_enabled: settings.pre.enabled, pre_start_at: toDb(settings.pre.startAt), pre_end_at: toDb(settings.pre.endAt), pre_bank_id: settings.questionBank.pre, pre_shuffle: !!settings.shuffle?.pre,
    post_enabled: settings.post.enabled, post_start_at: toDb(settings.post.startAt), post_end_at: toDb(settings.post.endAt), post_bank_id: settings.questionBank.post, post_shuffle: !!settings.shuffle?.post,
  })
  if (error) throw error
  const { data: participants } = await db.from("participants").select("id,nik").eq("role", "participant")
  const rows: any[] = []
  for (const p of participants || []) {
    const a = settings.allowRepeat[p.nik] || {}
    rows.push({ participant_id: p.id, test_type: "pre_test", allowed: !!a.pre })
    rows.push({ participant_id: p.id, test_type: "post_test", allowed: !!a.post })
  }
  if (rows.length) {
    const { error: e2 } = await db.from("repeat_permissions").upsert(rows, { onConflict: "participant_id,test_type" })
    if (e2) throw e2
  }
}

export function isSessionOpen(setting: SessionSetting, now = Date.now()) {
  if (!setting.enabled || !setting.startAt) return false
  if (now < new Date(setting.startAt).getTime()) return false
  if (setting.endAt && now > new Date(setting.endAt).getTime()) return false
  return true
}

export function sessionLabel(setting: SessionSetting, now = Date.now()) {
  if (!setting.enabled) return "Belum diaktifkan admin"
  if (!setting.startAt) return "Waktu mulai belum disetting"
  if (now < new Date(setting.startAt).getTime()) return "Belum dimulai"
  if (setting.endAt && now > new Date(setting.endAt).getTime()) return "Sudah berakhir"
  return "Sesi terbuka"
}

export function formatWaktu(value: string) {
  if (!value) return "-"
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return "-"
  const hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][d.getDay()]
  return `${hari}, ${d.toLocaleDateString("id-ID")} ${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
}
