import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { getSettings, saveSettings } from "@/lib/db"

export async function GET() {
  const user = getSession()
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  return NextResponse.json({ settings: await getSettings() })
}

export async function POST(req: NextRequest) {
  const user = getSession()
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const body = await req.json()
  await saveSettings(body.settings)
  return NextResponse.json({ ok: true })
}
