// 현재 사용자의 메뉴별 권한 (글쓰기 버튼, 수정/삭제 버튼 표시용)
// 실제 차단은 DB RLS(private.has_menu_permission)가 합니다. 여기 규칙은 그것과 같아야 합니다.
import "server-only"
import { cache } from "react"
import { createClient } from "@/lib/supabase/server"
import { getCurrentUser, type CurrentUser } from "@/lib/auth"

export type MenuPermission = { read: boolean; write: boolean; admin: boolean; user: CurrentUser | null }

/** 요청당 메뉴마다 한 번만 조회 */
export const getMenuPermission = cache(async (menuId: number): Promise<MenuPermission> => {
  const user = await getCurrentUser()
  if (user?.role === "admin") return { read: true, write: true, admin: true, user }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("menu_roles")
    .select("can_read, can_write, can_admin, roles!inner(code)")
    .eq("menu_id", menuId)
    .eq("roles.code", user?.role ?? "guest")
    .maybeSingle()
  if (error) throw new Error(`권한 조회 실패: ${error.message}`)

  // 쓰기/관리는 로그인해야 가능 (DB 정책이 authenticated 전용)
  return {
    read: !!data?.can_read,
    write: !!user && !!data?.can_write,
    admin: !!user && !!data?.can_admin,
    user,
  }
})

/** 글 수정/삭제 가능 여부: 작성자 본인 또는 메뉴 관리 권한 (posts_update / posts_delete 정책과 같음) */
export function canEditPost(perm: MenuPermission, post: { user_id: string | null }) {
  return !!perm.user && (perm.admin || post.user_id === perm.user.id)
}
