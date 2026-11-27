import Box from "@mui/material/Box"
import type { SxProps, Theme } from "@mui/material/styles"
import { isPlainText, sanitizePostHtml } from "@/lib/html"
import { contentSx } from "@/components/editor/contentStyles"

// 게시글 / 페이지 본문 표시. 저장할 때 정리했더라도 예전 데이터를 위해 그릴 때도 한 번 더 정리합니다.
export default function PostContent({ content, sx }: { content: string | null; sx?: SxProps<Theme> }) {
  const text = content ?? ""

  // 에디터 도입 전 글(태그 없는 일반 텍스트)은 줄바꿈 그대로 표시
  if (isPlainText(text)) {
    return <Box sx={[{ ...contentSx, whiteSpace: "pre-wrap" }, ...(Array.isArray(sx) ? sx : [sx])]}>{text}</Box>
  }

  return (
    <Box
      sx={[contentSx, ...(Array.isArray(sx) ? sx : [sx])]}
      dangerouslySetInnerHTML={{ __html: sanitizePostHtml(text) }}
    />
  )
}
