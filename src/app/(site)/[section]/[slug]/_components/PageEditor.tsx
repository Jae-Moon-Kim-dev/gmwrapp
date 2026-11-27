"use client"

// 'page' 메뉴(교회소개 등) 본문 수정 화면. 메뉴 관리 권한이 있을 때만 열립니다.
import { useRef, useState, useTransition } from "react"
import Stack from "@mui/material/Stack"
import Button from "@mui/material/Button"
import Alert from "@mui/material/Alert"
import NextLink from "@/components/ui/NextLink"
import RichEditor from "@/components/editor/RichEditor"
import { savePageAction } from "../_utils/actions"
import { uploadImage } from "../_utils/upload"

export default function PageEditor({ menuId, initialHtml, cancelHref }: { menuId: number; initialHtml: string; cancelHref: string }) {
  const html = useRef(initialHtml)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const save = () => {
    setError(null)
    startTransition(async () => {
      const result = await savePageAction(menuId, html.current)
      if (!result.ok) setError(result.message)
    })
  }

  return (
    <Stack spacing={2.5}>
      {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}
      <RichEditor
        initialHtml={initialHtml}
        onChange={(value) => (html.current = value)}
        onUploadImage={(file) => uploadImage(menuId, file)}
        onError={setError}
        minHeight={500}
        allowSource // 이 화면은 메뉴 관리 권한이 있어야 열림
      />
      <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
        <Button component={NextLink} href={cancelHref} variant="outlined" disabled={pending}>
          취소
        </Button>
        <Button variant="contained" onClick={save} disabled={pending}>
          {pending ? "저장 중..." : "저장"}
        </Button>
      </Stack>
    </Stack>
  )
}
