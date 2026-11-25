export const dynamic = "force-dynamic"

import dynamicImport from "next/dynamic"

const AdminClient = dynamicImport(
  () => import("./AdminClient"),
  { ssr: false, loading: () => <p>Memuat admin...</p> }
)

export default function AdminPage() {
  return <AdminClient />
}
