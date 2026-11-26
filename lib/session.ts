export type TestKey = "pre_test" | "post_test"

export interface SessionSetting {
  enabled: boolean
  startAt: string
  endAt: string
}

export interface AppSettings {
  pre: SessionSetting
  post: SessionSetting
  questionBank: { pre: string; post: string }
  shuffle: { pre: boolean; post: boolean }
  allowRepeat: Record<string, { pre?: boolean; post?: boolean }>
}

export const DEFAULT_SETTINGS: AppSettings = {
  pre: { enabled: false, startAt: "", endAt: "" },
  post: { enabled: false, startAt: "", endAt: "" },
  questionBank: { pre: "business_english", post: "business_english" },
  shuffle: { pre: false, post: false },
  allowRepeat: {},
}

export function sessionLabel(setting: SessionSetting, now = Date.now()): string {
  if (!setting.enabled) return "Belum diaktifkan admin"
  if (!setting.startAt) return "Waktu mulai belum disetting"
  if (now < new Date(setting.startAt).getTime()) return "Belum dimulai"
  if (setting.endAt && now > new Date(setting.endAt).getTime()) return "Sudah berakhir"
  return "Sesi terbuka"
}

export function isSessionOpen(setting: SessionSetting, now = Date.now()): boolean {
  if (!setting.enabled || !setting.startAt) return false
  if (now < new Date(setting.startAt).getTime()) return false
  if (setting.endAt && now > new Date(setting.endAt).getTime()) return false
  return true
}

export function canAttempt(nik: string, testType: TestKey, hasAttempt: boolean, settings: AppSettings, now = Date.now()): boolean {
  const key = testType === "pre_test" ? "pre" : "post"
  if (!isSessionOpen(settings[key], now)) return false
  if (!hasAttempt) return true
  return !!settings.allowRepeat[nik]?.[key]
}

export function formatWaktu(value: string): string {
  if (!value) return "-"
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return "-"
  const hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][d.getDay()]
  return `${hari}, ${d.toLocaleDateString("id-ID")} ${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
}
