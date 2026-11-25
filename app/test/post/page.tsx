export const dynamic = "force-dynamic"

import dynamicImport from "next/dynamic"

const ExamPostClient = dynamicImport(
  () => import("../../../components/Exam"),
  { ssr: false, loading: () => <p>Memuat ujian...</p> }
)

export default function PostTestPage() {
  return <ExamPostClient testType="post" />
}
