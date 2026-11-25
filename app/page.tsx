import Link from "next/link"

export default function LandingPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-indigo-50 to-indigo-100 px-4 py-8">
      <div className="max-w-2xl w-full bg-white p-6 sm:p-8 rounded-2xl shadow-lg text-center border border-indigo-100">
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
            📝
          </div>
        </div>
        <h1 className="text-3xl font-bold text-indigo-700 mb-4">
          Aplikasi Ujian Pre-Test &amp; Post-Test
        </h1>
        <p className="text-gray-600 mb-8 text-lg">
          Platform ujian pilihan ganda untuk pelatihan komunikasi bisnis
          bahasa Inggris. Kumpulkan 30 soal dalam 7 klaster materi, dengan
          laporan nilai akhir yang terstruktur.
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Link href="/login" className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-indigo-700 transition">
            Mulai Ujian
          </Link>
          <Link href="/admin" className="bg-gray-200 text-gray-800 px-6 py-3 rounded-xl font-semibold hover:bg-gray-300 transition">
            Akses Admin
          </Link>
        </div>
        <div className="mt-8 p-4 bg-indigo-50 rounded-xl text-sm text-gray-700">
          <h3 className="font-bold mb-2">Klaster Materi:</h3>
          <ul className="list-disc list-inside text-left">
            <li>Dasar Komunikasi &amp; Perkenalan</li>
            <li>Keterampilan Bertelepon</li>
            <li>Profil Institusi &amp; Percakapan Profesional</li>
            <li>Karir &amp; Pelayanan Tamu</li>
            <li>Istilah IT, Janji Temu &amp; Perbankan</li>
            <li>Presentasi, Keluhan &amp; Peralatan Kantor</li>
            <li>Pengembangan Diri &amp; Etos Kerja</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
