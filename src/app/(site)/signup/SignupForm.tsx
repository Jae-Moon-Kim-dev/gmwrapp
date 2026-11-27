"use client"

import { useActionState, useState } from "react"
import Box from "@mui/material/Box"
import Stack from "@mui/material/Stack"
import TextField from "@mui/material/TextField"
import Button from "@mui/material/Button"
import Alert from "@mui/material/Alert"
import Checkbox from "@mui/material/Checkbox"
import FormControlLabel from "@mui/material/FormControlLabel"
import Typography from "@mui/material/Typography"
import Divider from "@mui/material/Divider"
import NextLink from "@/components/ui/NextLink"
import { signUp, type SignupState } from "./actions"
import { NAME_MAX, PASSWORD_MIN, validateSignup } from "./rules"

const externalLink = { color: "primary.main", textDecoration: "underline" }

export default function SignupForm() {
  const [state, formAction, pending] = useActionState<SignupState, FormData>(signUp, {})
  // 액션 후 폼이 초기화되므로, 에러가 나도 다시 입력하지 않도록 값을 상태로 들고 있음 (비밀번호 제외)
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [checks, setChecks] = useState({ over14: false, agreeTerms: false, agreePrivacy: false })
  const [clientError, setClientError] = useState<string | null>(null)

  const allChecked = checks.over14 && checks.agreeTerms && checks.agreePrivacy
  const setAll = (value: boolean) => setChecks({ over14: value, agreeTerms: value, agreePrivacy: value })

  if (state.sentTo) {
    return (
      <Alert severity="success">
        <Typography sx={{ fontWeight: 700, mb: 1 }}>인증 메일을 보냈습니다.</Typography>
        <Typography variant="body2">
          {state.sentTo} 메일함에서 인증 링크를 눌러 가입을 완료해 주세요. 메일이 보이지 않으면 스팸함도 확인해 주세요.
        </Typography>
      </Alert>
    )
  }

  // 제출 전에 브라우저에서 먼저 검사 (서버에서도 다시 검사함)
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const fd = new FormData(e.currentTarget)
    const problem = validateSignup({
      email: email.trim().toLowerCase(),
      name: name.trim(),
      password: String(fd.get("password") ?? ""),
      passwordConfirm: String(fd.get("passwordConfirm") ?? ""),
      ...checks,
    })
    setClientError(problem)
    if (problem) e.preventDefault()
  }

  const error = clientError ?? state.error

  return (
    <Stack component="form" action={formAction} onSubmit={onSubmit} spacing={2.5} noValidate>
      <TextField
        name="email"
        type="email"
        label="이메일"
        autoComplete="email"
        required
        fullWidth
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        helperText="로그인 아이디로 쓰이며, 인증 메일을 받습니다."
      />
      <TextField
        name="name"
        label="이름"
        autoComplete="name"
        required
        fullWidth
        value={name}
        onChange={(e) => setName(e.target.value)}
        slotProps={{ htmlInput: { maxLength: NAME_MAX } }}
        helperText="게시판 작성자로 표시됩니다. 실명으로 입력해 주세요."
      />
      <TextField
        name="password"
        type="password"
        label="비밀번호"
        autoComplete="new-password"
        required
        fullWidth
        helperText={`${PASSWORD_MIN}자 이상`}
      />
      <TextField name="passwordConfirm" type="password" label="비밀번호 확인" autoComplete="new-password" required fullWidth />

      <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, px: 2, py: 1 }}>
        <FormControlLabel
          control={<Checkbox checked={allChecked} onChange={(e) => setAll(e.target.checked)} />}
          label={<Typography sx={{ fontWeight: 700 }}>모두 동의합니다</Typography>}
        />
        <Divider sx={{ my: 0.5 }} />
        <FormControlLabel
          control={<Checkbox name="over14" checked={checks.over14} onChange={(e) => setChecks({ ...checks, over14: e.target.checked })} />}
          label="(필수) 만 14세 이상입니다"
        />
        <FormControlLabel
          control={<Checkbox name="agreeTerms" checked={checks.agreeTerms} onChange={(e) => setChecks({ ...checks, agreeTerms: e.target.checked })} />}
          label={
            <>
              (필수){" "}
              <Box component={NextLink} href="/terms" target="_blank" sx={externalLink}>
                이용약관
              </Box>
              에 동의합니다
            </>
          }
        />
        <FormControlLabel
          control={<Checkbox name="agreePrivacy" checked={checks.agreePrivacy} onChange={(e) => setChecks({ ...checks, agreePrivacy: e.target.checked })} />}
          label="(필수) 개인정보 수집·이용에 동의합니다"
        />
        <Box
          component="table"
          sx={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: 13,
            color: "text.secondary",
            mb: 1,
            "& th, & td": { border: 1, borderColor: "divider", p: 0.75, textAlign: "left" },
            "& th": { bgcolor: "grey.50", whiteSpace: "nowrap", width: 72 },
          }}
        >
          <tbody>
            <tr><th>항목</th><td>이메일, 비밀번호, 이름</td></tr>
            <tr><th>목적</th><td>회원 식별·가입 승인, 게시판 작성자 표시</td></tr>
            <tr><th>보관 기간</th><td>회원 탈퇴 시까지 (탈퇴 후 지체 없이 파기)</td></tr>
          </tbody>
        </Box>
        <Typography variant="caption" sx={{ display: "block", color: "text.secondary", mb: 0.5 }}>
          동의하지 않으면 가입할 수 없습니다. 자세한 내용은{" "}
          <Box component={NextLink} href="/privacy" target="_blank" sx={externalLink}>
            개인정보 처리방침
          </Box>
          을 확인해 주세요.
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Button type="submit" variant="contained" size="large" disabled={pending}>
        {pending ? "가입 중..." : "회원가입"}
      </Button>
      <Typography variant="body2" sx={{ textAlign: "center", color: "text.secondary" }}>
        가입 후 교회 관리자의 승인을 받으면 글쓰기 등 회원 기능을 이용할 수 있습니다.
      </Typography>
    </Stack>
  )
}
