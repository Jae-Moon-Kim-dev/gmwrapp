import Box from "@mui/material/Box"
import Stack from "@mui/material/Stack"
import Typography from "@mui/material/Typography"
import AttachFileIcon from "@mui/icons-material/AttachFile"
import { fileUrl } from "@/lib/file-rules"
import { formatSize } from "@/lib/format-size"
import type { PostFile } from "@/lib/files"

// 글 상세의 첨부파일 목록. 링크는 /file/{id}?download → 권한 확인 후 R2 서명 URL로 이동
export default function Attachments({ files }: { files: PostFile[] }) {
  if (files.length === 0) return null

  return (
    <Box sx={{ mt: 3, p: 2, bgcolor: "grey.50", borderRadius: 1 }}>
      <Typography variant="body2" sx={{ fontWeight: 700, mb: 1 }}>
        첨부파일 {files.length}
      </Typography>
      <Stack spacing={0.5}>
        {files.map((f) => (
          <Stack key={f.id} direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <AttachFileIcon fontSize="small" sx={{ color: "text.secondary" }} />
            {/* 일반 링크(<a>): 다른 도메인(R2)으로 이동하므로 next/link를 쓰지 않음 */}
            <Box
              component="a"
              href={`${fileUrl(f.id)}?download=1`}
              sx={{ fontSize: 14, wordBreak: "break-all", "&:hover": { color: "primary.main", textDecoration: "underline" } }}
            >
              {f.original_name ?? "파일"}
            </Box>
            <Typography variant="caption" sx={{ color: "text.secondary", flexShrink: 0 }}>
              {formatSize(f.size)}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  )
}
