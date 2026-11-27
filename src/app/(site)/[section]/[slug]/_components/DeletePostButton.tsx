"use client"

import { useState, useTransition } from "react"
import Button from "@mui/material/Button"
import Dialog from "@mui/material/Dialog"
import DialogActions from "@mui/material/DialogActions"
import DialogContent from "@mui/material/DialogContent"
import DialogContentText from "@mui/material/DialogContentText"
import { deletePostAction } from "../_utils/actions"

export default function DeletePostButton({ postId }: { postId: number }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const remove = () => {
    startTransition(async () => {
      // 성공하면 목록으로 이동(redirect), 실패할 때만 결과가 돌아옵니다
      const result = await deletePostAction(postId)
      if (!result.ok) setError(result.message)
    })
  }

  return (
    <>
      <Button color="error" variant="outlined" onClick={() => { setError(null); setOpen(true) }}>
        삭제
      </Button>
      <Dialog open={open} onClose={() => !pending && setOpen(false)}>
        <DialogContent>
          <DialogContentText sx={{ color: error ? "error.main" : undefined }}>
            {error ?? "이 글을 삭제할까요? 첨부파일도 함께 삭제되며 되돌릴 수 없습니다."}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} disabled={pending}>
            취소
          </Button>
          {!error && (
            <Button color="error" variant="contained" onClick={remove} disabled={pending}>
              {pending ? "삭제 중..." : "삭제"}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  )
}
