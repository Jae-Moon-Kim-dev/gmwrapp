import type { Metadata } from "next"
import { Suspense } from "react"
import Container from "@mui/material/Container"
import Typography from "@mui/material/Typography"
import Box from "@mui/material/Box"
import NextLink from "@/components/ui/NextLink"
import LoginForm from "./LoginForm"

export const metadata: Metadata = { title: "로그인" }

export default function LoginPage() {
  return (
    <Container maxWidth="xs" sx={{ py: 10 }}>
      <Typography variant="h5" component="h1" sx={{ mb: 4, textAlign: "center", color: "primary.main" }}>
        로그인
      </Typography>
      {/* useSearchParams를 쓰므로 Suspense 필요 */}
      <Suspense>
        <LoginForm />
      </Suspense>
      <Typography variant="body2" sx={{ mt: 3, textAlign: "center", color: "text.secondary" }}>
        아직 회원이 아니신가요?{" "}
        <Box component={NextLink} href="/signup" sx={{ color: "primary.main", fontWeight: 700 }}>
          회원가입
        </Box>
      </Typography>
    </Container>
  )
}
