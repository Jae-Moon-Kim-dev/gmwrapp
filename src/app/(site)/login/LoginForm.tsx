"use client"

import { useActionState } from "react"
import { useSearchParams } from "next/navigation"
import Stack from "@mui/material/Stack"
import TextField from "@mui/material/TextField"
import Button from "@mui/material/Button"
import Alert from "@mui/material/Alert"
import { signIn, type LoginState } from "./actions"

export default function LoginForm() {
  const searchParams = useSearchParams()
  const next = searchParams.get("next") ?? "/"
  // /auth/confirm에서 인증 링크 처리에 실패하면 ?error=confirm으로 옴
  const confirmFailed = searchParams.get("error") === "confirm"
  const [state, formAction, pending] = useActionState<LoginState, FormData>(signIn, {})

  return (
    <Stack component="form" action={formAction} spacing={2.5}>
      {confirmFailed && (
        <Alert severity="warning">
          인증 링크가 만료되었거나 이미 사용되었습니다. 이미 인증했다면 로그인해 주세요.
        </Alert>
      )}
      <input type="hidden" name="next" value={next} />
      <TextField name="email" type="email" label="이메일" autoComplete="email" required fullWidth />
      <TextField name="password" type="password" label="비밀번호" autoComplete="current-password" required fullWidth />
      {state.error && <Alert severity="error">{state.error}</Alert>}
      <Button type="submit" variant="contained" size="large" disabled={pending}>
        {pending ? "로그인 중..." : "로그인"}
      </Button>
    </Stack>
  )
}
