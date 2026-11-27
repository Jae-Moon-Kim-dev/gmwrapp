"use client"

// 메뉴별 권한 화면
// 메뉴 한 줄에 역할(방문자, 교인)별로 단계를 하나 고릅니다: 권한없음 / 읽기 / 쓰기 / 관리
// 바뀐 칸만 모아 저장 버튼으로 한 번에 저장하고, 성공하면 서버가 표를 다시 조회해 내려줍니다.
import { Fragment, useState, useTransition } from "react"
import Paper from "@mui/material/Paper"
import Stack from "@mui/material/Stack"
import Typography from "@mui/material/Typography"
import Button from "@mui/material/Button"
import Radio from "@mui/material/Radio"
import RadioGroup from "@mui/material/RadioGroup"
import FormControlLabel from "@mui/material/FormControlLabel"
import Table from "@mui/material/Table"
import TableBody from "@mui/material/TableBody"
import TableCell from "@mui/material/TableCell"
import TableContainer from "@mui/material/TableContainer"
import TableHead from "@mui/material/TableHead"
import TableRow from "@mui/material/TableRow"
import Snackbar from "@mui/material/Snackbar"
import Alert from "@mui/material/Alert"
import type { PermissionChange, PermissionRole, PermissionRow } from "@/lib/admin/permissions"
import { PERMISSION_LEVELS, type PermissionLevel } from "@/lib/admin/permission-rules"
import { menuTypeLabel } from "@/lib/admin/menu-rules"
import { savePermissionsAction } from "@/app/admin/permissions/_utils/actions"

type Notice = { severity: "success" | "error"; text: string } | null

const key = (menuId: number, roleId: number) => `${menuId}:${roleId}`

function toLevelMap(rows: PermissionRow[]) {
  const map: Record<string, PermissionLevel> = {}
  for (const row of rows) {
    for (const [roleId, level] of Object.entries(row.levels)) map[key(row.menuId, Number(roleId))] = level
  }
  return map
}

export default function PermissionManager({ roles, rows }: { roles: PermissionRole[]; rows: PermissionRow[] }) {
  const [levels, setLevels] = useState(() => toLevelMap(rows))
  const [notice, setNotice] = useState<Notice>(null)
  const [pending, startTransition] = useTransition()

  // 저장 후 서버가 새 표를 내려주면 화면 값을 그 값으로 맞춥니다.
  const [prevRows, setPrevRows] = useState(rows)
  if (rows !== prevRows) {
    setPrevRows(rows)
    setLevels(toLevelMap(rows))
  }

  const saved = toLevelMap(rows)
  const changes: PermissionChange[] = rows.flatMap((row) =>
    roles
      .filter((role) => levels[key(row.menuId, role.id)] !== saved[key(row.menuId, role.id)])
      .map((role) => ({ menuId: row.menuId, roleId: role.id, level: levels[key(row.menuId, role.id)] })),
  )

  function save() {
    startTransition(async () => {
      const result = await savePermissionsAction(changes)
      setNotice(
        result.ok
          ? { severity: "success", text: `${changes.length}건을 저장했습니다.` }
          : { severity: "error", text: result.message },
      )
    })
  }

  if (rows.length === 0) {
    return (
      <Typography sx={{ mt: 4, color: "text.disabled" }}>
        권한을 정할 메뉴가 없습니다. 메뉴 관리에서 메뉴를 먼저 추가하세요.
      </Typography>
    )
  }

  return (
    <>
      <TableContainer component={Paper} variant="outlined" sx={{ mt: 3 }}>
        <Table size="small" sx={{ minWidth: 720 }}>
          <TableHead>
            <TableRow>
              <TableCell>상위메뉴</TableCell>
              <TableCell>하위메뉴</TableCell>
              <TableCell>종류</TableCell>
              <TableCell>역할</TableCell>
              <TableCell>권한</TableCell>
              <TableCell align="center">단계</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <Fragment key={row.menuId}>
                {roles.map((role, i) => {
                  const k = key(row.menuId, role.id)
                  const level = levels[k]
                  const changed = level !== saved[k]
                  const isLast = i === roles.length - 1
                  return (
                    <TableRow key={role.id} sx={{ bgcolor: changed ? "action.selected" : undefined }}>
                      {i === 0 && (
                        <>
                          <TableCell rowSpan={roles.length}>{row.groupName}</TableCell>
                          <TableCell rowSpan={roles.length} sx={{ fontWeight: 700 }}>{row.menuName}</TableCell>
                          <TableCell rowSpan={roles.length}>{menuTypeLabel(row.menuType)}</TableCell>
                        </>
                      )}
                      <TableCell sx={{ borderBottom: isLast ? undefined : "1px dashed", borderColor: "divider" }}>
                        {role.name}
                      </TableCell>
                      <TableCell sx={{ py: 0, borderBottom: isLast ? undefined : "1px dashed", borderColor: "divider" }}>
                        <RadioGroup
                          row
                          value={level}
                          onChange={(e) => setLevels((prev) => ({ ...prev, [k]: Number(e.target.value) as PermissionLevel }))}
                          aria-label={`${row.menuName} ${role.name} 권한`}
                        >
                          {PERMISSION_LEVELS.map((p) => (
                            <FormControlLabel
                              key={p.value}
                              value={p.value}
                              control={<Radio size="small" />}
                              label={p.label}
                              disabled={p.value > role.maxLevel || pending}
                              slotProps={{ typography: { variant: "body2" } }}
                            />
                          ))}
                        </RadioGroup>
                      </TableCell>
                      <TableCell
                        align="center"
                        sx={{
                          fontWeight: 700,
                          color: level === 0 ? "error.main" : "primary.main",
                          borderBottom: isLast ? undefined : "1px dashed",
                          borderColor: "divider",
                        }}
                      >
                        {level}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Stack direction="row" spacing={1} sx={{ mt: 2, justifyContent: "flex-end", alignItems: "center" }}>
        {changes.length > 0 && (
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            {changes.length}건 바뀜
          </Typography>
        )}
        <Button disabled={changes.length === 0 || pending} onClick={() => setLevels(saved)}>
          되돌리기
        </Button>
        <Button variant="contained" disabled={changes.length === 0 || pending} onClick={save}>
          저장
        </Button>
      </Stack>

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
