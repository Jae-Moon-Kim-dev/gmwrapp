import type { SxProps, Theme } from "@mui/material/styles"

// 게시글 본문 모양. 에디터(RichEditor)와 보기 화면(PostContent)이 같은 스타일을 씁니다.
export const contentSx: SxProps<Theme> = {
  lineHeight: 1.9,
  wordBreak: "keep-all",
  overflowWrap: "anywhere",
  "& > :first-of-type": { mt: 0 },
  "& p": { my: 1 },
  "& h2": { fontSize: 24, fontWeight: 800, mt: 4, mb: 1.5 },
  "& h3": { fontSize: 20, fontWeight: 700, mt: 3, mb: 1 },
  "& h4": { fontSize: 17, fontWeight: 700, mt: 2.5, mb: 1 },
  "& ul, & ol": { pl: 3, my: 1 },
  "& blockquote": {
    my: 2,
    mx: 0,
    pl: 2,
    borderLeft: 4,
    borderColor: "divider",
    color: "text.secondary",
  },
  "& a": { color: "primary.main", textDecoration: "underline" },
  // YouTube / Vimeo 임베드: 가로 꽉 채우고 16:9
  "& iframe": { display: "block", width: "100%", height: "auto", aspectRatio: "16 / 9", border: 0, my: 2, borderRadius: 1 },
  "& img": { display: "block", maxWidth: "100%", height: "auto", my: 2, borderRadius: 1 },
  "& hr": { my: 3, border: 0, borderTop: 1, borderColor: "divider" },
  "& code": { fontFamily: "monospace", bgcolor: "grey.100", px: 0.5, borderRadius: 0.5 },
  "& pre": { bgcolor: "grey.100", p: 2, borderRadius: 1, overflowX: "auto", "& code": { bgcolor: "transparent", p: 0 } },
}
