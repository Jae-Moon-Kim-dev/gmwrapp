"use client"

// 글쓰기 / 글 수정 화면
import { useRef, useState, useTransition } from "react"
import Box from "@mui/material/Box"
import Stack from "@mui/material/Stack"
import TextField from "@mui/material/TextField"
import FormControlLabel from "@mui/material/FormControlLabel"
import Checkbox from "@mui/material/Checkbox"
import Button from "@mui/material/Button"
import Alert from "@mui/material/Alert"
import Typography from "@mui/material/Typography"
import IconButton from "@mui/material/IconButton"
import CircularProgress from "@mui/material/CircularProgress"
import AttachFileIcon from "@mui/icons-material/AttachFile"
import CloseIcon from "@mui/icons-material/Close"
import NextLink from "@/components/ui/NextLink"
import RichEditor from "@/components/editor/RichEditor"
import { ACCEPT, MAX_ATTACHMENTS } from "@/lib/file-rules"
import { formatSize } from "@/lib/format-size"
import { savePostAction } from "../_utils/actions"
import { uploadFile, uploadImage } from "../_utils/upload"

type Attachment = { id: number; original_name: string | null; size: number | null }

type Props = {
  menuId: number
  /** 취소 시 돌아갈 주소 */
  cancelHref: string
  /** 메뉴 관리 권한: 공지 체크박스, HTML 소스 편집 표시 */
  canNotice: boolean
  /** 수정일 때 기존 글 */
  post?: { id: number; title: string; content: string; isNotice: boolean; attachments: Attachment[] }
}

export default function PostForm({ menuId, cancelHref, canNotice, post }: Props) {
  const [title, setTitle] = useState(post?.title ?? "")
  const [isNotice, setIsNotice] = useState(post?.isNotice ?? false)
  const html = useRef(post?.content ?? "")
  const [existing, setExisting] = useState<Attachment[]>(post?.attachments ?? [])
  const [removedIds, setRemovedIds] = useState<number[]>([])
  const [added, setAdded] = useState<Attachment[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const fileRef = useRef<HTMLInputElement>(null)

  const attachmentCount = existing.length + added.length

  const addFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setError(null)
    if (attachmentCount + files.length > MAX_ATTACHMENTS) {
      setError(`첨부파일은 ${MAX_ATTACHMENTS}개까지 올릴 수 있습니다.`)
      return
    }
    setUploading(true)
    try {
      for (const file of Array.from(files)) {
        const id = await uploadFile(menuId, "attachment", file)
        setAdded((prev) => [...prev, { id, original_name: file.name, size: file.size }])
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "파일을 올리지 못했습니다.")
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  const removeExisting = (id: number) => {
    setExisting((prev) => prev.filter((f) => f.id !== id))
    setRemovedIds((prev) => [...prev, id])
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!title.trim()) {
      setError("제목을 입력하세요.")
      return
    }
    startTransition(async () => {
      // 성공하면 서버에서 글 상세로 이동(redirect)하고, 실패할 때만 결과가 돌아옵니다
      const result = await savePostAction({
        menuId,
        postId: post?.id ?? null,
        title,
        content: html.current,
        isNotice,
        attachmentIds: added.map((f) => f.id),
        removedAttachmentIds: removedIds,
      })
      if (!result.ok) setError(result.message)
    })
  }

  const busy = pending || uploading

  return (
    <Box component="form" onSubmit={submit} noValidate>
      <Stack spacing={2.5}>
        {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
          <TextField
            label="제목"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            fullWidth
            slotProps={{ htmlInput: { maxLength: 200 } }}
          />
          {canNotice && (
            <FormControlLabel
              control={<Checkbox checked={isNotice} onChange={(e) => setIsNotice(e.target.checked)} />}
              label="공지로 등록"
              sx={{ flexShrink: 0 }}
            />
          )}
        </Stack>

        <RichEditor
          initialHtml={post?.content}
          onChange={(value) => (html.current = value)}
          onUploadImage={(file) => uploadImage(menuId, file)}
          onError={setError}
          allowSource={canNotice}
        />

        <Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1 }}>
            <Typography sx={{ fontWeight: 700 }}>첨부파일</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {attachmentCount}/{MAX_ATTACHMENTS} · 파일당 10MB
            </Typography>
          </Stack>
          {[...existing, ...added].map((f) => (
            <Stack key={f.id} direction="row" spacing={1} sx={{ alignItems: "center", py: 0.25 }}>
              <AttachFileIcon fontSize="small" sx={{ color: "text.secondary" }} />
              <Typography variant="body2" sx={{ wordBreak: "break-all" }}>
                {f.original_name} <Box component="span" sx={{ color: "text.secondary" }}>({formatSize(f.size)})</Box>
              </Typography>
              <IconButton
                size="small"
                aria-label={`${f.original_name} 삭제`}
                onClick={() =>
                  existing.some((x) => x.id === f.id)
                    ? removeExisting(f.id)
                    : setAdded((prev) => prev.filter((x) => x.id !== f.id))
                }
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Stack>
          ))}
          <Button
            variant="outlined"
            size="small"
            startIcon={uploading ? <CircularProgress size={16} /> : <AttachFileIcon />}
            disabled={busy || attachmentCount >= MAX_ATTACHMENTS}
            onClick={() => fileRef.current?.click()}
            sx={{ mt: 1 }}
          >
            파일 선택
          </Button>
          <input ref={fileRef} type="file" hidden multiple accept={ACCEPT.attachment} onChange={(e) => addFiles(e.target.files)} />
        </Box>

        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", pt: 2, borderTop: 1, borderColor: "divider" }}>
          <Button component={NextLink} href={cancelHref} variant="outlined" disabled={pending}>
            취소
          </Button>
          <Button type="submit" variant="contained" disabled={busy}>
            {pending ? "저장 중..." : post ? "수정" : "등록"}
          </Button>
        </Stack>
      </Stack>
    </Box>
  )
}
