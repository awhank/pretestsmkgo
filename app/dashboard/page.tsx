export const dynamic = "force-dynamic"

import dynamicImport from "next/dynamic"

const DashboardClient = dynamicImport(
  () => import("./DashboardClient"),
  { ssr: false, loading: () => <p>Memuat...</p> }
)

export default function DashboardPage() {
  return <DashboardClient />
}
