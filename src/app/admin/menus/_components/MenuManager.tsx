"use client"

// 메뉴 관리 화면
// 왼쪽: 메뉴 트리 + 순서 변경 / 오른쪽: 선택한 메뉴 수정 또는 새 메뉴 추가
// 저장/삭제/순서 저장은 _utils/actions.ts의 Server Action을 부르고, 성공하면 서버가 목록을 다시 조회해 내려줍니다.
import { useState, useTransition } from "react"
import Grid from "@mui/material/Grid"
import Paper from "@mui/material/Paper"
import Stack from "@mui/material/Stack"
import Box from "@mui/material/Box"
import Typography from "@mui/material/Typography"
import Button from "@mui/material/Button"
import IconButton from "@mui/material/IconButton"
import Tooltip from "@mui/material/Tooltip"
import Divider from "@mui/material/Divider"
import Chip from "@mui/material/Chip"
import List from "@mui/material/List"
import ListItemButton from "@mui/material/ListItemButton"
import ListItemIcon from "@mui/material/ListItemIcon"
import ListItemText from "@mui/material/ListItemText"
import TextField from "@mui/material/TextField"
import MenuItem from "@mui/material/MenuItem"
import FormControlLabel from "@mui/material/FormControlLabel"
import Switch from "@mui/material/Switch"
import Dialog from "@mui/material/Dialog"
import DialogTitle from "@mui/material/DialogTitle"
import DialogContent from "@mui/material/DialogContent"
import DialogContentText from "@mui/material/DialogContentText"
import DialogActions from "@mui/material/DialogActions"
import Snackbar from "@mui/material/Snackbar"
import Alert from "@mui/material/Alert"
import AddIcon from "@mui/icons-material/Add"
import FolderIcon from "@mui/icons-material/Folder"
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined"
import VerticalAlignTopIcon from "@mui/icons-material/VerticalAlignTop"
import VerticalAlignBottomIcon from "@mui/icons-material/VerticalAlignBottom"
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp"
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown"
import type { Menu, MenuGroup } from "@/lib/menus"
import {
  MENU_TYPES,
  menuTypeLabel,
  validateMenuInput,
  type MenuInput,
  type MenuInputErrors,
  type MenuType,
} from "@/lib/admin/menu-rules"
import { deleteMenuAction, saveMenuAction, saveMenuOrderAction, type MenuActionResult } from "@/app/admin/menus/_utils/actions"

type MoveTo = "first" | "up" | "down" | "last"

type Confirm =
  | { kind: "save"; title: string; input: MenuInput }
  | { kind: "delete"; title: string }
  | { kind: "order"; title: string }
  | null

type Notice = { severity: "success" | "error"; text: string } | null

export default function MenuManager({ menus }: { menus: MenuGroup[] }) {
  const [tree, setTree] = useState(menus)
  const [orderChanged, setOrderChanged] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(menus[0]?.id ?? null)
  const [mode, setMode] = useState<"edit" | "new">(menus.length ? "edit" : "new")
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [notice, setNotice] = useState<Notice>(null)
  const [pending, startTransition] = useTransition()

  // 저장 후 서버가 새 목록을 내려주면 화면 상태를 그 목록으로 맞춥니다.
  const [prevMenus, setPrevMenus] = useState(menus)
  if (menus !== prevMenus) {
    setPrevMenus(menus)
    setTree(menus)
    setOrderChanged(false)
  }

  const allMenus = tree.flatMap((g) => [g, ...g.children])
  const selected = allMenus.find((m) => m.id === selectedId) ?? null

  function select(id: number) {
    setSelectedId(id)
    setMode("edit")
  }

  // 같은 단계(그룹끼리, 또는 같은 그룹의 하위 메뉴끼리) 안에서만 순서를 바꿉니다.
  function move(to: MoveTo) {
    if (!selected) return
    const reorder = <T extends Menu>(list: T[]) => {
      const from = list.findIndex((m) => m.id === selected.id)
      const target = { first: 0, up: from - 1, down: from + 1, last: list.length - 1 }[to]
      if (from < 0 || target < 0 || target >= list.length || target === from) return list
      const next = [...list]
      next.splice(target, 0, ...next.splice(from, 1))
      setOrderChanged(true)
      return next.map((m, i) => ({ ...m, sort_order: i + 1 }))
    }

    setTree((prev) =>
      selected.parent_id === null
        ? reorder(prev)
        : prev.map((g) => (g.id === selected.parent_id ? { ...g, children: reorder(g.children) } : g)),
    )
  }

  function handleConfirm() {
    if (!confirm) return
    const current = confirm

    startTransition(async () => {
      let result: MenuActionResult
      if (current.kind === "save") {
        result = await saveMenuAction(mode === "edit" ? selectedId : null, current.input)
      } else if (current.kind === "delete") {
        result = await deleteMenuAction(selectedId!)
      } else {
        result = await saveMenuOrderAction(allMenus.map(({ id, sort_order }) => ({ id, sort_order })))
      }

      setConfirm(null)
      if (!result.ok) {
        setNotice({ severity: "error", text: result.message })
        return
      }

      if (current.kind === "delete") {
        setSelectedId(null)
      } else if (current.kind === "save" && result.id) {
        select(result.id)
      }
      setNotice({ severity: "success", text: current.kind === "delete" ? "삭제했습니다." : "저장했습니다." })
    })
  }

  const canMove = !!selected && mode === "edit"

  return (
    <>
      <Grid container spacing={3} sx={{ mt: 3 }}>
        {/* 메뉴 트리 */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Paper variant="outlined">
            <Stack direction="row" sx={{ alignItems: "center", px: 2, py: 1.5 }}>
              <Typography sx={{ fontWeight: 700, flex: 1 }}>메뉴 목록</Typography>
              <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={() => setMode("new")}>
                추가
              </Button>
            </Stack>
            <Divider />

            {tree.length === 0 ? (
              <Typography sx={{ p: 4, textAlign: "center", color: "text.disabled" }}>
                등록된 메뉴가 없습니다.
              </Typography>
            ) : (
              <List dense sx={{ minHeight: 352, maxHeight: 560, overflowY: "auto" }}>
                {tree.map((group) => (
                  <Box key={group.id}>
                    <MenuRow menu={group} selected={mode === "edit" && selectedId === group.id} onSelect={select} />
                    {group.children.map((child) => (
                      <MenuRow
                        key={child.id}
                        menu={child}
                        depth={1}
                        selected={mode === "edit" && selectedId === child.id}
                        onSelect={select}
                      />
                    ))}
                  </Box>
                ))}
              </List>
            )}

            <Divider />
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", px: 1.5, py: 1 }}>
              <OrderButton title="맨 위로" onClick={() => move("first")} disabled={!canMove}>
                <VerticalAlignTopIcon fontSize="small" />
              </OrderButton>
              <OrderButton title="위로" onClick={() => move("up")} disabled={!canMove}>
                <KeyboardArrowUpIcon fontSize="small" />
              </OrderButton>
              <OrderButton title="아래로" onClick={() => move("down")} disabled={!canMove}>
                <KeyboardArrowDownIcon fontSize="small" />
              </OrderButton>
              <OrderButton title="맨 아래로" onClick={() => move("last")} disabled={!canMove}>
                <VerticalAlignBottomIcon fontSize="small" />
              </OrderButton>
              <Box sx={{ flex: 1 }} />
              <Button
                size="small"
                variant="contained"
                disabled={!orderChanged}
                onClick={() => setConfirm({ kind: "order", title: "메뉴 순서를 저장하시겠습니까?" })}
              >
                순서 저장
              </Button>
            </Stack>
          </Paper>
        </Grid>

        {/* 수정 / 추가 폼 */}
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper variant="outlined">
            <Box sx={{ px: 2, py: 1.5 }}>
              <Typography sx={{ fontWeight: 700 }}>
                {mode === "new" ? "새 메뉴 추가" : selected ? `${selected.name} 수정` : "메뉴를 선택하세요"}
              </Typography>
            </Box>
            <Divider />
            {(mode === "new" || selected) && (
              <MenuForm
                // 선택이 바뀌거나 저장 후 새 목록이 오면 폼을 새로 만들어 입력값을 맞춥니다.
                key={mode === "new" ? "new" : `${selected!.id}-${selected!.updated_at}`}
                mode={mode}
                menu={mode === "edit" ? selected : null}
                groups={tree}
                onCancel={() => tree.length && select(selected?.id ?? tree[0].id)}
                onSave={(input) => setConfirm({ kind: "save", title: "저장하시겠습니까?", input })}
                onDelete={() => setConfirm({ kind: "delete", title: `'${selected?.name}' 메뉴를 삭제하시겠습니까?` })}
              />
            )}
          </Paper>
        </Grid>
      </Grid>

      <Dialog open={!!confirm} onClose={() => !pending && setConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{confirm?.title}</DialogTitle>
        {confirm?.kind === "delete" && (
          <DialogContent>
            <DialogContentText>
              하위 메뉴와 메뉴별 권한도 함께 삭제되며 되돌릴 수 없습니다. 게시글이 있는 메뉴는 삭제되지 않습니다.
            </DialogContentText>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setConfirm(null)} color="inherit" disabled={pending}>
            취소
          </Button>
          <Button
            onClick={handleConfirm}
            loading={pending}
            variant="contained"
            color={confirm?.kind === "delete" ? "error" : "primary"}
          >
            {confirm?.kind === "delete" ? "삭제" : "저장"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={!!notice}
        autoHideDuration={notice?.severity === "error" ? 6000 : 3000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={notice?.severity} variant="filled" onClose={() => setNotice(null)}>
          {notice?.text}
        </Alert>
      </Snackbar>
    </>
  )
}

function MenuRow({
  menu,
  depth = 0,
  selected,
  onSelect,
}: {
  menu: Menu
  depth?: number
  selected: boolean
  onSelect: (id: number) => void
}) {
  return (
    <ListItemButton selected={selected} onClick={() => onSelect(menu.id)} sx={{ pl: 2 + depth * 3 }}>
      <ListItemIcon sx={{ minWidth: 32 }}>
        {depth === 0 ? (
          <FolderIcon fontSize="small" color="primary" />
        ) : (
          <DescriptionOutlinedIcon fontSize="small" />
        )}
      </ListItemIcon>
      <ListItemText
        primary={menu.name}
        secondary={depth > 0 ? `${menuTypeLabel(menu.menu_type)} · /${menu.slug ?? ""}` : undefined}
        slotProps={{
          primary: { sx: { fontWeight: depth === 0 ? 700 : 400, color: menu.is_visible ? undefined : "text.disabled" } },
        }}
      />
      {!menu.is_visible && <Chip label="숨김" size="small" variant="outlined" />}
    </ListItemButton>
  )
}

function OrderButton({
  title,
  disabled,
  onClick,
  children,
}: {
  title: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Tooltip title={title}>
      {/* disabled 버튼은 이벤트를 못 받아서 span으로 감쌉니다 (MUI Tooltip 안내) */}
      <span>
        <IconButton size="small" onClick={onClick} disabled={disabled} aria-label={title}>
          {children}
        </IconButton>
      </span>
    </Tooltip>
  )
}

function MenuForm({
  mode,
  menu,
  groups,
  onCancel,
  onSave,
  onDelete,
}: {
  mode: "edit" | "new"
  menu: Menu | null
  groups: MenuGroup[]
  onCancel: () => void
  onSave: (input: MenuInput) => void
  onDelete: () => void
}) {
  const [values, setValues] = useState<MenuInput>(() => ({
    menu_type: (menu?.menu_type as MenuType | null) ?? (menu && menu.parent_id === null ? "group" : "page"),
    parent_id: menu ? menu.parent_id : (groups[0]?.id ?? null),
    name: menu?.name ?? "",
    slug: menu?.slug ?? "",
    url: menu?.url ?? "",
    is_visible: menu?.is_visible ?? true,
  }))
  const [errors, setErrors] = useState<MenuInputErrors>({})

  const isGroup = values.menu_type === "group"
  // 기존 메뉴의 그룹 ↔ 하위 메뉴 전환은 막습니다 (하위 메뉴/게시글이 꼬임).
  const lockType = mode === "edit"
  // 저장할 값: group이면 상위 메뉴 없음, 아니면 선택한 그룹 (그룹 → 하위로 바꾼 직후엔 첫 그룹)
  const input: MenuInput = { ...values, parent_id: isGroup ? null : (values.parent_id ?? groups[0]?.id ?? null) }

  function set<K extends keyof MenuInput>(key: K, value: MenuInput[K]) {
    setValues((v) => ({ ...v, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const parentSlug = groups.find((g) => g.id === input.parent_id)?.slug
  const previewPath = isGroup ? `/${values.slug}` : `/${parentSlug ?? "…"}/${values.slug}`

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(e: React.SyntheticEvent) => {
        e.preventDefault()
        const next = validateMenuInput(input)
        setErrors(next)
        if (Object.keys(next).length === 0) onSave(input)
      }}
      sx={{ p: 3 }}
    >
      <Stack spacing={2.5}>
        <TextField
          select
          label="메뉴 종류"
          value={values.menu_type}
          onChange={(e) => set("menu_type", e.target.value as MenuType)}
          disabled={lockType && menu?.parent_id === null}
          error={!!errors.menu_type}
          helperText={errors.menu_type ?? (lockType && menu?.parent_id === null ? "최상위 메뉴는 그룹으로 고정됩니다." : undefined)}
          required
          fullWidth
        >
          {MENU_TYPES.filter((t) => !lockType || (menu?.parent_id === null) === (t.value === "group")).map((t) => (
            <MenuItem key={t.value} value={t.value}>
              {t.label}
            </MenuItem>
          ))}
        </TextField>

        {!isGroup && (
          <TextField
            select
            label="상위 메뉴"
            value={input.parent_id ?? ""}
            onChange={(e) => set("parent_id", Number(e.target.value))}
            error={!!errors.parent_id}
            helperText={errors.parent_id}
            required
            fullWidth
          >
            {groups.map((g) => (
              <MenuItem key={g.id} value={g.id}>
                {g.name}
              </MenuItem>
            ))}
          </TextField>
        )}

        <TextField
          label="이름"
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          error={!!errors.name}
          helperText={errors.name ?? "최대 10글자"}
          required
          fullWidth
        />

        <TextField
          label="주소 (slug)"
          value={values.slug}
          onChange={(e) => set("slug", e.target.value.trim().toLowerCase())}
          error={!!errors.slug}
          helperText={errors.slug ?? `페이지 주소: ${previewPath}`}
          required
          fullWidth
        />

        <TextField
          label="외부 링크 (선택)"
          value={values.url}
          onChange={(e) => set("url", e.target.value.trim())}
          error={!!errors.url}
          helperText={errors.url ?? "비워 두면 위 페이지 주소로 연결됩니다. 다른 사이트로 보낼 때만 입력하세요."}
          placeholder="https://"
          fullWidth
        />

        <FormControlLabel
          control={<Switch checked={values.is_visible} onChange={(e) => set("is_visible", e.target.checked)} />}
          label={values.is_visible ? "공개 (메뉴에 표시)" : "숨김 (메뉴에 표시 안 함)"}
        />
      </Stack>

      <Stack direction="row" spacing={1} sx={{ mt: 4, justifyContent: "flex-end" }}>
        {mode === "edit" ? (
          <Button color="error" variant="outlined" onClick={onDelete}>
            삭제
          </Button>
        ) : (
          <Button color="inherit" onClick={onCancel}>
            취소
          </Button>
        )}
        <Button type="submit" variant="contained" sx={{ px: 4 }}>
          저장
        </Button>
      </Stack>
    </Box>
  )
}
