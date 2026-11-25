"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export default function LoginClient() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: username.trim(), password: password.trim() }) })
      const data = await res.json()
      if (!res.ok) { setError(data.error || "Login gagal"); return }
      router.push(data.user.role === "admin" ? "/admin" : "/dashboard")
      router.refresh()
    } catch {
      setError("Gagal menghubungi server.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4 py-8">
      <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg w-full max-w-md border border-gray-100">
        <div className="flex justify-center mb-6">
          <div className="w-12 h-12 bg-indigo-600 rounded-lg flex items-center justify-center text-white text-xl">🔐</div>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">Masuk ke Ujian</h1>
        <p className="text-gray-600 mb-6 text-center text-sm">Peserta: username = NIK, password diberikan admin. Admin gunakan akun administrator.</p>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">{error}</div>}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
            <input type="text" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="NIK peserta / admin" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input type="password" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Masukkan password" required />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-indigo-300 transition">{loading ? "Memproses..." : "Masuk"}</button>
        </form>
      </div>
    </div>
  )
}
