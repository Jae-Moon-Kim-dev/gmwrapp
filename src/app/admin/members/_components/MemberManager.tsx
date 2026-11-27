"use client"

// 회원 관리 화면
// 위: 이메일 검색 + 역할 필터 / 가운데: 회원 표(체크박스 선택) / 선택하면: 역할 일괄 변경
// 변경은 _utils/actions.ts의 Server Action을 부르고, 성공하면 서버가 목록을 다시 조회해 내려줍니다.
import { useState, useTransition } from "react"
import Paper from "@mui/material/Paper"
import Stack from "@mui/material/Stack"
import Typography from "@mui/material/Typography"
import Button from "@mui/material/Button"
import TextField from "@mui/material/TextField"
import MenuItem from "@mui/material/MenuItem"
import Chip from "@mui/material/Chip"
import Checkbox from "@mui/material/Checkbox"
import Table from "@mui/material/Table"
import TableBody from "@mui/material/TableBody"
import TableCell from "@mui/material/TableCell"
import TableContainer from "@mui/material/TableContainer"
import TableHead from "@mui/material/TableHead"
import TableRow from "@mui/material/TableRow"
import TablePagination from "@mui/material/TablePagination"
import Dialog from "@mui/material/Dialog"
import DialogTitle from "@mui/material/DialogTitle"
import DialogContent from "@mui/material/DialogContent"
import DialogContentText from "@mui/material/DialogContentText"
import DialogActions from "@mui/material/DialogActions"
import Snackbar from "@mui/material/Snackbar"
import Alert from "@mui/material/Alert"
import type { Member, Role } from "@/lib/admin/members"
import { formatDate } from "@/lib/format"
import { updateMemberRolesAction } from "@/app/admin/members/_utils/actions"

const ROWS_PER_PAGE = 20

type Notice = { severity: "success" | "error"; text: string } | null

export default function MemberManager({
  members,
  roles,
  currentUserId,
  initialRoleId = null,
}: {
  members: Member[]
  roles: Role[]
  currentUserId: string
  /** 처음 열 때 걸러 볼 역할 (주소의 ?role=) */
  initialRoleId?: number | null
}) {
  const [keyword, setKeyword] = useState("")
  const [roleFilter, setRoleFilter] = useState<number | "all">(initialRoleId ?? "all")
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [targetRoleId, setTargetRoleId] = useState<number | "">("")
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)
  const [pending, startTransition] = useTransition()

  // 변경 후 서버가 새 목록을 내려주면 선택을 비웁니다.
  const [prevMembers, setPrevMembers] = useState(members)
  if (members !== prevMembers) {
    setPrevMembers(members)
    setSelected(new Set())
  }

  const roleById = new Map(roles.map((r) => [r.id, r]))
  const q = keyword.trim().toLowerCase()
  const filtered = members.filter(
    (m) => (roleFilter === "all" || m.role_id === roleFilter) && (!q || m.email.toLowerCase().includes(q)),
  )
  const lastPage = Math.max(0, Math.ceil(filtered.length / ROWS_PER_PAGE) - 1)
  const currentPage = Math.min(page, lastPage)
  const rows = filtered.slice(currentPage * ROWS_PER_PAGE, (currentPage + 1) * ROWS_PER_PAGE)

  // 본인은 역할을 바꿀 수 없으므로 선택 대상에서 뺍니다.
  const selectableRows = rows.filter((m) => m.id !== currentUserId)
  const allRowsSelected = selectableRows.length > 0 && selectableRows.every((m) => selected.has(m.id))
  const someRowsSelected = selectableRows.some((m) => selected.has(m.id))

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAllRows() {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const m of selectableRows) {
        if (allRowsSelected) next.delete(m.id)
        else next.add(m.id)
      }
      return next
    })
  }

  function changeFilter(apply: () => void) {
    apply()
    setPage(0)
  }

  function submit() {
    if (targetRoleId === "") return
    const ids = [...selected]
    const roleName = roleById.get(targetRoleId)?.name ?? ""
    setConfirmOpen(false)
    startTransition(async () => {
      const result = await updateMemberRolesAction(ids, targetRoleId)
      setNotice(
        result.ok
          ? { severity: "success", text: `${ids.length}명의 역할을 '${roleName}'(으)로 바꿨습니다.` }
          : { severity: "error", text: result.message },
      )
    })
  }

  const targetRole = targetRoleId === "" ? null : roleById.get(targetRoleId)

  return (
    <>
      <Paper variant="outlined" sx={{ mt: 3, p: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <TextField
            select
            size="small"
            label="역할"
            value={roleFilter}
            onChange={(e) => changeFilter(() => setRoleFilter(e.target.value === "all" ? "all" : Number(e.target.value)))}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="all">전체</MenuItem>
            {roles.map((r) => (
              <MenuItem key={r.id} value={r.id}>{r.name}</MenuItem>
            ))}
          </TextField>
          <TextField
            size="small"
            label="이메일 검색"
            value={keyword}
            onChange={(e) => changeFilter(() => setKeyword(e.target.value))}
            sx={{ flex: 1 }}
          />
        </Stack>
      </Paper>

      {selected.size > 0 && (
        <Paper variant="outlined" sx={{ mt: 2, p: 2, bgcolor: "action.hover" }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
            <Typography sx={{ fontWeight: 700 }}>{selected.size}명 선택</Typography>
            <TextField
              select
              size="small"
              label="바꿀 역할"
              value={targetRoleId}
              onChange={(e) => setTargetRoleId(Number(e.target.value))}
              sx={{ minWidth: 160 }}
            >
              {roles.map((r) => (
                <MenuItem key={r.id} value={r.id}>{r.name}</MenuItem>
              ))}
            </TextField>
            <Button variant="contained" disabled={targetRoleId === "" || pending} onClick={() => setConfirmOpen(true)}>
              역할 변경
            </Button>
            <Button disabled={pending} onClick={() => setSelected(new Set())}>
              선택 해제
            </Button>
          </Stack>
        </Paper>
      )}

      <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox
                  checked={allRowsSelected}
                  indeterminate={someRowsSelected && !allRowsSelected}
                  disabled={selectableRows.length === 0}
                  onChange={toggleAllRows}
                  slotProps={{ input: { "aria-label": "이 페이지 전체 선택" } }}
                />
              </TableCell>
              <TableCell>이메일</TableCell>
              <TableCell>역할</TableCell>
              <TableCell>가입일</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((m) => {
              const isMe = m.id === currentUserId
              const role = roleById.get(m.role_id)
              return (
                <TableRow key={m.id} hover selected={selected.has(m.id)}>
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={selected.has(m.id)}
                      disabled={isMe}
                      onChange={() => toggle(m.id)}
                      slotProps={{ input: { "aria-label": `${m.email} 선택` } }}
                    />
                  </TableCell>
                  <TableCell>
                    {m.email}
                    {isMe && <Chip label="나" size="small" sx={{ ml: 1 }} />}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={role?.name ?? "알 수 없음"}
                      size="small"
                      color={role?.code === "admin" ? "primary" : "default"}
                      variant={role?.code === "guest" ? "outlined" : "filled"}
                    />
                  </TableCell>
                  <TableCell>{formatDate(m.created_at)}</TableCell>
                </TableRow>
              )
            })}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} sx={{ py: 6, textAlign: "center", color: "text.disabled" }}>
                  {members.length === 0 ? "회원이 없습니다." : "조건에 맞는 회원이 없습니다."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={filtered.length}
          page={currentPage}
          rowsPerPage={ROWS_PER_PAGE}
          rowsPerPageOptions={[]}
          onPageChange={(_, p) => setPage(p)}
          labelDisplayedRows={({ from, to, count }) => `${count}명 중 ${from}-${to}`}
        />
      </TableContainer>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>역할 변경</DialogTitle>
        <DialogContent>
          <DialogContentText>
            선택한 {selected.size}명의 역할을 &apos;{targetRole?.name}&apos;(으)로 바꿀까요?
            {targetRole?.code === "guest" && " 비회원과 같은 권한만 갖게 됩니다."}
            {targetRole?.code === "admin" && " 관리자 화면에 들어올 수 있게 됩니다."}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>취소</Button>
          <Button variant="contained" onClick={submit}>변경</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={notice !== null} autoHideDuration={4000} onClose={() => setNotice(null)}>
        {notice ? (
          <Alert severity={notice.severity} onClose={() => setNotice(null)} variant="filled">
            {notice.text}
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  )
}
