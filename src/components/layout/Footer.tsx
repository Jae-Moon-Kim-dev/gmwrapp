import Box from "@mui/material/Box"
import Container from "@mui/material/Container"
import Typography from "@mui/material/Typography"
import NextLink from "@/components/ui/NextLink"
import { SITE_INFO } from "@/lib/site-info"

export default function Footer() {
  return (
    <Box component="footer" sx={{ mt: 8, bgcolor: "primary.dark", color: "grey.400", py: 4 }}>
      <Container maxWidth="lg">
        <Typography sx={{ fontWeight: 700, color: "common.white" }}>{SITE_INFO.name}</Typography>
        {/* 주소, 전화번호는 src/lib/site-info.ts에서 바꾸세요 */}
        <Typography variant="body2" sx={{ mt: 1 }}>
          {SITE_INFO.address} · 전화 {SITE_INFO.phone}
        </Typography>
        <Box sx={{ display: "flex", gap: 2, mt: 2, fontSize: 13 }}>
          <Box component={NextLink} href="/terms" sx={{ "&:hover": { color: "common.white" } }}>
            이용약관
          </Box>
          {/* 개인정보 처리방침은 눈에 띄게 표시하는 것이 원칙 */}
          <Box component={NextLink} href="/privacy" sx={{ fontWeight: 700, color: "common.white" }}>
            개인정보 처리방침
          </Box>
        </Box>
        <Typography variant="caption" sx={{ display: "block", mt: 2, color: "grey.600" }}>
          © {SITE_INFO.name}. All rights reserved.
        </Typography>
      </Container>
    </Box>
  )
}
