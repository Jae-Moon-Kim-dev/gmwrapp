// 관리자용 메뉴 조회 / 추가 / 수정 / 삭제 / 순서
// 사이트용 조회(getMenuTree, getMenuByPath, menuHref)는 lib/menus.ts에 있습니다.
// 아래 쓰기 함수를 부른 Server Action에서는 updateTag("menus")로 사이트 메뉴 캐시를 지우세요.
import "server-only"
import type { PostgrestError } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/server"
import { requireAdmin } from "@/lib/auth"
import { selectMenus, toTree, type MenuGroup } from "@/lib/menus"
import type { MenuInput } from "@/lib/admin/menu-rules"
import { insertDefaultPermissions } from "@/lib/admin/permissions"

/**
 * 관리자용 메뉴 트리: 숨김 메뉴까지 모두, 캐시 없이 로그인 쿠키 기준으로 읽습니다.
 * 저장 직후 화면에 바로 반영돼야 해서 사이트용 캐시를 쓰지 않습니다.
 */
export async function getAdminMenuTree(): Promise<MenuGroup[]> {
  await requireAdmin()
  return toTree(await selectMenus(await createClient()))
}

// ── 관리자 쓰기 ──────────────────────────────────────────────
// 모두 requireAdmin()을 먼저 부르고, DB에서는 RLS(menus_admin)가 한 번 더 막습니다.
// 입력값 검사(validateMenuInput)는 호출하는 Server Action에서 합니다.

/** DB 에러를 관리자에게 보여줄 문장으로 바꿉니다. */
function menuWriteError(action: string, error: PostgrestError) {
  if (error.code === "23505") return new Error("같은 상위 메뉴 안에 같은 주소(slug)가 이미 있습니다.")
  if (error.code === "23503") return new Error("이 메뉴(또는 하위 메뉴)에 게시글이 있어 삭제할 수 없습니다. 게시글을 먼저 옮기거나 지워 주세요.")
  return new Error(`메뉴 ${action} 실패: ${error.message}`)
}

function toRow(input: MenuInput) {
  return {
    menu_type: input.menu_type,
    parent_id: input.menu_type === "group" ? null : input.parent_id,
    name: input.name.trim(),
    slug: input.slug,
    url: input.url || null,
    is_visible: input.is_visible,
  }
}

/**
 * 메뉴 추가. 같은 단계의 맨 뒤에 붙습니다. 새 메뉴 id를 돌려줍니다.
 * 메뉴 그룹이 아니면 기본 권한(permission-rules의 DEFAULT_LEVELS)도 같이 넣습니다.
 */
export async function createMenu(input: MenuInput): Promise<number> {
  const user = await requireAdmin()
  const supabase = await createClient()
  const row = toRow(input)

  const last = row.parent_id === null
    ? supabase.from("menus").select("sort_order").is("parent_id", null)
    : supabase.from("menus").select("sort_order").eq("parent_id", row.parent_id)
  const { data: lastRow } = await last.order("sort_order", { ascending: false }).limit(1).maybeSingle()

  const { data, error } = await supabase
    .from("menus")
    .insert({ ...row, sort_order: (lastRow?.sort_order ?? 0) + 1, created_by: user.id })
    .select("id")
    .single()

  if (error) throw menuWriteError("추가", error)
  if (row.menu_type !== "group") await insertDefaultPermissions(data.id, user.id)
  return data.id
}

/** 메뉴 수정 */
export async function updateMenu(id: number, input: MenuInput) {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.from("menus").update(toRow(input)).eq("id", id)
  if (error) throw menuWriteError("수정", error)
}

/**
 * 메뉴 삭제. 하위 메뉴와 menu_roles는 DB에서 같이 지워지고(CASCADE),
 * 게시글이 남아 있으면 DB가 거부합니다(posts.menu_id RESTRICT).
 */
export async function deleteMenu(id: number) {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.from("menus").delete().eq("id", id)
  if (error) throw menuWriteError("삭제", error)
}

/** 순서 저장: [{ id, sort_order }, ...] */
export async function updateMenuOrder(items: { id: number; sort_order: number }[]) {
  await requireAdmin()
  const supabase = await createClient()
  // 메뉴 수가 적어서 한 건씩 UPDATE합니다. 일부가 실패해도 화면에 바꾼 순서가 남아 있어서, 순서 저장을 다시 누르면 됩니다.
  const results = await Promise.all(
    items.map(({ id, sort_order }) => supabase.from("menus").update({ sort_order }).eq("id", id)),
  )
  const failed = results.find((r) => r.error)
  if (failed?.error) throw menuWriteError("순서 저장", failed.error)
}
