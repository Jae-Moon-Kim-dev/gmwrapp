"use server"

// 메뉴 관리 Server Action: 입력 검사 → src/lib/admin/menus 호출 → 캐시 갱신
// 화면에서 넘어온 값은 믿지 않고 여기서 다시 검사합니다.
import { refresh, updateTag } from "next/cache"
import { requireAdmin } from "@/lib/auth"
import { createMenu, deleteMenu, updateMenu, updateMenuOrder } from "@/lib/admin/menus"
import { validateMenuInput, type MenuInput } from "@/lib/admin/menu-rules"

export type MenuActionResult =
  | { ok: true; id?: number }
  | { ok: false; message: string }

/** 메뉴 추가(id 없음) 또는 수정(id 있음) */
export async function saveMenuAction(id: number | null, input: MenuInput): Promise<MenuActionResult> {
  await requireAdmin()

  const errors = validateMenuInput(input)
  const firstError = Object.values(errors).find(Boolean)
  if (firstError) return { ok: false, message: firstError }

  return run(async () => {
    if (id === null) return createMenu(input)
    await updateMenu(id, input)
    return id
  })
}

export async function deleteMenuAction(id: number): Promise<MenuActionResult> {
  await requireAdmin()
  return run(() => deleteMenu(id))
}

export async function saveMenuOrderAction(items: { id: number; sort_order: number }[]): Promise<MenuActionResult> {
  await requireAdmin()

  if (!items.every((i) => Number.isInteger(i.id) && Number.isInteger(i.sort_order))) {
    return { ok: false, message: "순서 값이 올바르지 않습니다." }
  }
  return run(() => updateMenuOrder(items))
}

/**
 * 실행 후 사이트 메뉴 캐시를 지우고 현재 화면을 다시 조회합니다. 에러는 문장으로 돌려줍니다.
 * 에러여도 다시 조회합니다. (메뉴는 추가됐는데 기본 권한 저장만 실패한 경우 등, 일부만 반영됐을 수 있음)
 */
async function run(fn: () => Promise<number | void>): Promise<MenuActionResult> {
  try {
    const id = await fn()
    return { ok: true, id: id ?? undefined }
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "저장 중 오류가 발생했습니다." }
  } finally {
    updateTag("menus")
    refresh()
  }
}
