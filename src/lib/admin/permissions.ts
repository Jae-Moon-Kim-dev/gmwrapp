// 메뉴별 권한 (menu_roles) 조회 / 저장 - 관리자 전용
import "server-only"
import { createClient } from "@/lib/supabase/server"
import { requireAdmin } from "@/lib/auth"
import { selectMenus, toTree } from "@/lib/menus"
import {
  DEFAULT_LEVELS,
  flagsOf,
  levelOf,
  maxLevelFor,
  type PermissionLevel,
} from "@/lib/admin/permission-rules"

/** 권한을 정하는 역할 (admin 제외, 방문자 → 교인 순) */
export type PermissionRole = { id: number; code: string; name: string; maxLevel: PermissionLevel }

/** 표 한 줄 = 메뉴 하나. levels는 { 역할 id: 단계 } */
export type PermissionRow = {
  menuId: number
  groupName: string
  menuName: string
  menuType: string | null
  levels: Record<number, PermissionLevel>
}

export type PermissionChange = { menuId: number; roleId: number; level: PermissionLevel }

async function getPermissionRoles(): Promise<PermissionRole[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("roles").select("id, code, name").neq("code", "admin").order("id")
  if (error) throw new Error(`역할 조회 실패: ${error.message}`)
  return data
    .map((r) => ({ ...r, maxLevel: maxLevelFor(r.code) }))
    .sort((a, b) => a.maxLevel - b.maxLevel || a.id - b.id)
}

/** 메뉴 그룹을 뺀 모든 메뉴(숨김 포함)와 역할별 단계. menu_roles 행이 없으면 0(권한없음) */
export async function getPermissionTable(): Promise<{ roles: PermissionRole[]; rows: PermissionRow[] }> {
  await requireAdmin()
  const supabase = await createClient()

  // admin/menus의 getAdminMenuTree를 쓰면 서로 import하게 되므로 직접 읽습니다. (숨김 메뉴 포함, 캐시 없음)
  const [tree, roles, { data: menuRoles, error }] = await Promise.all([
    selectMenus(supabase).then(toTree),
    getPermissionRoles(),
    supabase.from("menu_roles").select("menu_id, role_id, can_read, can_write, can_admin"),
  ])
  if (error) throw new Error(`권한 조회 실패: ${error.message}`)

  const byKey = new Map(menuRoles.map((mr) => [`${mr.menu_id}:${mr.role_id}`, mr]))

  const rows = tree.flatMap((group) =>
    group.children.map((menu) => ({
      menuId: menu.id,
      groupName: group.name,
      menuName: menu.name,
      menuType: menu.menu_type,
      levels: Object.fromEntries(roles.map((r) => [r.id, levelOf(byKey.get(`${menu.id}:${r.id}`))])),
    })),
  )
  return { roles, rows }
}

/** 바뀐 칸만 저장합니다. 역할별 최대 단계를 넘거나 admin 역할이면 거부합니다. */
export async function savePermissions(changes: PermissionChange[]) {
  await requireAdmin()
  const roles = await getPermissionRoles()
  const roleById = new Map(roles.map((r) => [r.id, r]))

  for (const c of changes) {
    const role = roleById.get(c.roleId)
    if (!role) throw new Error("권한을 바꿀 수 없는 역할입니다.")
    if (c.level > role.maxLevel) throw new Error(`${role.name}에게는 읽기까지만 줄 수 있습니다.`)
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from("menu_roles")
    .upsert(changes.map((c) => ({ menu_id: c.menuId, role_id: c.roleId, ...flagsOf(c.level) })))
  if (error) {
    if (error.code === "23503") throw new Error("삭제된 메뉴가 있습니다. 새로고침 후 다시 저장해 주세요.")
    throw new Error(`권한 저장 실패: ${error.message}`)
  }
}

/** 새 메뉴에 기본 권한(DEFAULT_LEVELS)을 넣습니다. createMenu에서 부릅니다. */
export async function insertDefaultPermissions(menuId: number, createdBy: string) {
  const supabase = await createClient()
  const { data: roles, error: rolesError } = await supabase
    .from("roles")
    .select("id, code")
    .in("code", Object.keys(DEFAULT_LEVELS))
  if (rolesError) throw new Error(`기본 권한 저장 실패: ${rolesError.message}`)

  const { error } = await supabase.from("menu_roles").insert(
    roles.map((r) => ({ menu_id: menuId, role_id: r.id, created_by: createdBy, ...flagsOf(DEFAULT_LEVELS[r.code]) })),
  )
  if (error) throw new Error(`메뉴는 추가했지만 기본 권한 저장에 실패했습니다. 메뉴별 권한에서 직접 정해 주세요. (${error.message})`)
}
