import type { Metadata } from "next"
import Container from "@mui/material/Container"
import Typography from "@mui/material/Typography"
import Button from "@mui/material/Button"
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlineOutlined"
import NextLink from "@/components/ui/NextLink"

// 가입 완료 안내 (이메일 인증 링크를 누르거나, 인증이 꺼져 있으면 가입 직후 이동)
export const metadata: Metadata = { title: "가입 완료" }

export default function SignupDonePage() {
  return (
    <Container maxWidth="sm" sx={{ py: 12, textAlign: "center" }}>
      <CheckCircleOutlineIcon color="primary" sx={{ fontSize: 56 }} />
      <Typography variant="h5" component="h1" sx={{ mt: 2, color: "primary.main" }}>
        회원가입이 완료되었습니다
      </Typography>
      <Typography sx={{ mt: 2, color: "text.secondary", lineHeight: 1.9 }}>
        교회 관리자가 확인 후 승인하면 글쓰기 등 회원 기능을 이용할 수 있습니다.
        <br />
        승인 전에도 공개된 게시물은 볼 수 있습니다.
      </Typography>
      <Button component={NextLink} href="/" variant="contained" sx={{ mt: 4 }}>
        홈으로
      </Button>
    </Container>
  )
}
