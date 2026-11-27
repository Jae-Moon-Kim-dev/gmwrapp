// 관리자 대시보드 요약: 승인 대기, 회원 수, 게시글 수, 최근 글
import "server-only"
import { createClient } from "@/lib/supabase/server"
import { requireAdmin } from "@/lib/auth"
import { selectMenus, toTree } from "@/lib/menus"
import { getMembers, getRoles, type Role } from "@/lib/admin/members"

const RECENT_DAYS = 7
const RECENT_POST_LIMIT = 10

export type RecentPost = {
  id: number
  title: string
  menuName: string
  href: string | null
  author: string
  createdAt: string
}

export type Dashboard = {
  /** 가입한 guest = 승인 대기 (가입하면 guest로 시작, 관리자가 member로 바꿔 줌) */
  pendingCount: number
  memberTotal: number
  /** 역할 순서대로 [{ 역할, 인원 }] */
  membersByRole: { role: Role; count: number }[]
  postTotal: number
  postRecentCount: number
  recentDays: number
  recentPosts: RecentPost[]
}

export async function getDashboard(): Promise<Dashboard> {
  await requireAdmin()
  // createClient()가 io()를 먼저 불러 prerender에서 빠지므로, 이후 Date.now()를 써도 됩니다.
  const supabase = await createClient()
  const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000).toISOString()

  const [members, roles, menus, total, recent, latest] = await Promise.all([
    getMembers(),
    getRoles(),
    selectMenus(supabase).then(toTree),
    supabase.from("posts").select("id", { count: "exact", head: true }),
    supabase.from("posts").select("id", { count: "exact", head: true }).gte("created_at", since),
    supabase
      .from("posts")
      .select("id, title, menu_id, user_id, created_at")
      .order("created_at", { ascending: false })
      .limit(RECENT_POST_LIMIT),
  ])
  for (const r of [total, recent, latest]) {
    if (r.error) throw new Error(`게시글 조회 실패: ${r.error.message}`)
  }

  const guest = roles.find((r) => r.code === "guest")
  const emailById = new Map(members.map((m) => [m.id, m.email]))

  // 메뉴 id → { 이름, 글 주소 앞부분 }  (숨김 메뉴 포함)
  const menuById = new Map(
    menus.flatMap((g) =>
      g.children.map((m) => [m.id, { name: m.name, base: g.slug && m.slug ? `/${g.slug}/${m.slug}` : null }] as const),
    ),
  )

  return {
    pendingCount: guest ? members.filter((m) => m.role_id === guest.id).length : 0,
    memberTotal: members.length,
    membersByRole: roles.map((role) => ({ role, count: members.filter((m) => m.role_id === role.id).length })),
    postTotal: total.count ?? 0,
    postRecentCount: recent.count ?? 0,
    recentDays: RECENT_DAYS,
    recentPosts: (latest.data ?? []).map((p) => {
      const menu = menuById.get(p.menu_id)
      return {
        id: p.id,
        title: p.title,
        menuName: menu?.name ?? "(삭제된 메뉴)",
        href: menu?.base ? `${menu.base}/${p.id}` : null,
        author: (p.user_id && emailById.get(p.user_id)) || "(알 수 없음)",
        createdAt: p.created_at,
      }
    }),
  }
}
