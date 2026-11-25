export const dynamic = "force-dynamic"

import dynamicImport from "next/dynamic"

const ResultClient = dynamicImport(
  () => import("../ResultClient"),
  { ssr: false, loading: () => <p>Memuat hasil...</p> }
)

export default function ResultPage() {
  return <ResultClient />
}
