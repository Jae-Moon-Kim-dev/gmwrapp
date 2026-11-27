import type { Metadata } from "next"
import { Suspense } from "react"
import { redirect } from "next/navigation"
import Box from "@mui/material/Box"
import Container from "@mui/material/Container"
import Typography from "@mui/material/Typography"
import NextLink from "@/components/ui/NextLink"
import { getCurrentUser } from "@/lib/auth"
import SignupForm from "./SignupForm"

export const metadata: Metadata = { title: "회원가입" }

export default function SignupPage() {
  return (
    <Container maxWidth="xs" sx={{ py: 10 }}>
      <Typography variant="h5" component="h1" sx={{ mb: 4, textAlign: "center", color: "primary.main" }}>
        회원가입
      </Typography>
      <Suspense>
        <RedirectIfLoggedIn />
      </Suspense>
      <SignupForm />
      <Typography variant="body2" sx={{ mt: 3, textAlign: "center", color: "text.secondary" }}>
        이미 회원이신가요?{" "}
        <Box component={NextLink} href="/login" sx={{ color: "primary.main", fontWeight: 700 }}>
          로그인
        </Box>
      </Typography>
    </Container>
  )
}

/** 이미 로그인했으면 홈으로 (쿠키를 읽으므로 Suspense 안에서) */
async function RedirectIfLoggedIn() {
  if (await getCurrentUser()) redirect("/")
  return null
}
