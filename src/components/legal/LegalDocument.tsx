import Box from "@mui/material/Box"
import Container from "@mui/material/Container"
import Typography from "@mui/material/Typography"

// 이용약관 / 개인정보 처리방침 공용 틀
export type LegalSection = { title: string; body: React.ReactNode }

export default function LegalDocument({
  title,
  intro,
  sections,
  effectiveDate,
}: {
  title: string
  intro?: React.ReactNode
  sections: LegalSection[]
  effectiveDate: string
}) {
  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Typography variant="h4" component="h1" sx={{ color: "primary.main", mb: 3 }}>
        {title}
      </Typography>
      {intro && <Typography sx={{ mb: 4, lineHeight: 1.9 }}>{intro}</Typography>}

      {sections.map((s) => (
        <Box component="section" key={s.title} sx={{ mb: 4 }}>
          <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
            {s.title}
          </Typography>
          <Box
            sx={{
              lineHeight: 1.9,
              color: "text.secondary",
              "& p": { my: 0.5 },
              "& ol, & ul": { pl: 3, my: 0.5 },
              "& table": { width: "100%", borderCollapse: "collapse", my: 1, fontSize: 14 },
              "& th, & td": { border: 1, borderColor: "divider", p: 1, textAlign: "left", verticalAlign: "top" },
              "& th": { bgcolor: "grey.50", color: "text.primary", whiteSpace: "nowrap" },
            }}
          >
            {s.body}
          </Box>
        </Box>
      ))}

      <Typography sx={{ mt: 6, pt: 3, borderTop: 1, borderColor: "divider", color: "text.secondary" }}>
        부칙: 이 {title}은(는) {effectiveDate}부터 시행합니다.
      </Typography>
    </Container>
  )
}
