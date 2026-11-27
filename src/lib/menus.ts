// 사이트용 메뉴 조회
// 메뉴는 모든 방문자에게 같으므로 쿠키 없이 읽고 캐시합니다.
// 관리자에서 메뉴를 바꾸면 Server Action이 updateTag("menus")로 캐시를 지웁니다. (관리자용은 lib/admin/menus.ts)
import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import type { SupabaseClient } from "@supabase/supabase-js"
import { createPublicClient } from "@/lib/supabase/public"
import type { Database, Tables } from "@/types/database"

export type MenuType = "group" | "page" | "board" | "gallery" | "sermon"
export type Menu = Tables<"menus">
export type MenuGroup = Menu & { children: Menu[] }

/** 헤더/모바일 메뉴에 넘기는 링크 (주소는 서버에서 미리 만듦) */
export type NavLink = { id: number; name: string; href: string }
export type NavGroup = { id: number; name: string; links: NavLink[] }

/** menus 전체 조회 (sort_order 순). 어떤 클라이언트로 읽을지는 호출하는 쪽이 정합니다. */
export async function selectMenus(supabase: SupabaseClient<Database>): Promise<Menu[]> {
  const { data, error } = await supabase.from("menus").select("*").order("sort_order")
  if (error) throw new Error(`메뉴 조회 실패: ${error.message}`)
  return data
}

/** 평평한 메뉴 목록 → [{ 그룹, children: [하위 메뉴...] }] */
export function toTree(menus: Menu[]): MenuGroup[] {
  return menus
    .filter((m) => m.parent_id === null)
    .map((group) => ({
      ...group,
      children: menus.filter((m) => m.parent_id === group.id),
    }))
}

async function getAllMenus(): Promise<Menu[]> {
  "use cache"
  cacheTag("menus")
  cacheLife("hours")

  return selectMenus(createPublicClient())
}

/** 상단 메뉴 트리: [{ 교회소개, children: [교회소개, 섬기는분, ...] }, ...] */
export async function getMenuTree(): Promise<MenuGroup[]> {
  return toTree(await getAllMenus())
}

/** 헤더/모바일 메뉴용: 이름과 링크 주소만 */
export async function getNavMenus(): Promise<NavGroup[]> {
  const tree = await getMenuTree()
  return tree.map((group) => ({
    id: group.id,
    name: group.name,
    links: group.children.map((menu) => ({ id: menu.id, name: menu.name, href: menuHref(group, menu) })),
  }))
}

/** 주소(/about/intro)로 메뉴 찾기 */
export async function getMenuByPath(section: string, slug: string) {
  const tree = await getMenuTree()
  const group = tree.find((g) => g.slug === section)
  const menu = group?.children.find((m) => m.slug === slug)
  return group && menu ? { group, menu } : null
}

/** id로 메뉴 찾기 (Server Action에서 메뉴 종류·주소 확인용) */
export async function getMenuById(menuId: number) {
  const tree = await getMenuTree()
  for (const group of tree) {
    const menu = group.children.find((m) => m.id === menuId)
    if (menu) return { group, menu, path: `/${group.slug}/${menu.slug}` }
  }
  return null
}

// 외부 링크 규칙. admin/menu-rules.ts의 입력 검사(EXTERNAL_URL)와 같아야 합니다.
// (menu-rules는 클라이언트에서도 쓰여 server-only인 이 파일을 import할 수 없어 따로 둡니다.)
const EXTERNAL_URL = /^https?:\/\//

/**
 * 메뉴 링크 주소. 페이지는 slug로 찾으므로 링크도 slug로 만듭니다: /{그룹 slug}/{메뉴 slug}
 * url은 외부 링크 전용이고, http(s)://로 시작할 때만 사용합니다.
 */
export function menuHref(group: { slug: string | null }, menu: { slug: string | null; url: string | null }) {
  if (menu.url && EXTERNAL_URL.test(menu.url)) return menu.url
  if (!group.slug || !menu.slug) return "#"
  return `/${group.slug}/${menu.slug}`
}
