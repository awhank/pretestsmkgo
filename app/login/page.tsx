export const dynamic = "force-dynamic"

import dynamicImport from "next/dynamic"

const LoginClient = dynamicImport(
  () => import("./LoginClient"),
  { ssr: false, loading: () => <p>Memuat...</p> }
)

export default function LoginPageWrapper() {
  return <LoginClient />
}
