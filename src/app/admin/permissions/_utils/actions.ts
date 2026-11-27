"use server"

// 메뉴별 권한 Server Action: 입력 검사 → src/lib/admin/permissions 호출 → 화면 다시 조회
import { refresh } from "next/cache"
import { requireAdmin } from "@/lib/auth"
import { savePermissions, type PermissionChange } from "@/lib/admin/permissions"
import { isPermissionLevel } from "@/lib/admin/permission-rules"

export type PermissionActionResult = { ok: true } | { ok: false; message: string }

export async function savePermissionsAction(changes: PermissionChange[]): Promise<PermissionActionResult> {
  await requireAdmin()

  if (!Array.isArray(changes) || changes.length === 0) return { ok: false, message: "바뀐 권한이 없습니다." }
  const valid = changes.every(
    (c) => Number.isInteger(c?.menuId) && Number.isInteger(c?.roleId) && isPermissionLevel(c?.level),
  )
  if (!valid) return { ok: false, message: "권한 값이 올바르지 않습니다." }

  try {
    await savePermissions(changes.map(({ menuId, roleId, level }) => ({ menuId, roleId, level })))
    refresh()
    return { ok: true }
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "저장 중 오류가 발생했습니다." }
  }
}
