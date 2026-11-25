export const dynamic = "force-dynamic"

import dynamicImport from "next/dynamic"

const ExamPreClient = dynamicImport(
  () => import("../../../components/Exam"),
  { ssr: false, loading: () => <p>Memuat ujian...</p> }
)

export default function PreTestPage() {
  return <ExamPreClient testType="pre" />
}
