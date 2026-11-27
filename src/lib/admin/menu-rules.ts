// 메뉴 입력값 규칙. 관리자 화면(클라이언트)과 Server Action(서버)이 같은 검사를 씁니다.
// 클라이언트에서도 import하므로 "server-only"를 붙이지 않습니다.
// (lib/menus.ts는 server-only라 여기서는 type만 가져옵니다.)
import type { MenuType } from "@/lib/menus"

export type { MenuType }

export const MENU_TYPES: { value: MenuType; label: string }[] = [
  { value: "group", label: "메뉴 그룹" },
  { value: "page", label: "페이지" },
  { value: "board", label: "게시판" },
  { value: "gallery", label: "갤러리" },
  { value: "sermon", label: "설교" },
]

export const menuTypeLabel = (t: string | null) => MENU_TYPES.find((m) => m.value === t)?.label ?? "미지정"

// 외부 링크 규칙. lib/menus.ts의 menuHref와 같아야 합니다.
const EXTERNAL_URL = /^https?:\/\//

/** 메뉴 추가/수정 입력값. group이면 parent_id는 null */
export type MenuInput = {
  menu_type: MenuType
  parent_id: number | null
  name: string
  slug: string
  url: string
  is_visible: boolean
}

export type MenuInputErrors = Partial<Record<keyof MenuInput, string>>

/** 문제가 없으면 빈 객체 */
export function validateMenuInput(v: MenuInput): MenuInputErrors {
  const errors: MenuInputErrors = {}
  const isGroup = v.menu_type === "group"

  if (!MENU_TYPES.some((t) => t.value === v.menu_type)) errors.menu_type = "메뉴 종류를 선택하세요."
  if (!v.name.trim()) errors.name = "이름을 입력하세요."
  else if (v.name.length > 10) errors.name = "10글자 이하로 입력하세요."
  if (!v.slug.trim()) errors.slug = "주소를 입력하세요."
  else if (!/^[a-z0-9-]+$/.test(v.slug)) errors.slug = "영문 소문자, 숫자, -만 쓸 수 있습니다."
  if (isGroup && v.parent_id !== null) errors.parent_id = "메뉴 그룹은 상위 메뉴를 가질 수 없습니다."
  if (!isGroup && v.parent_id === null) errors.parent_id = "상위 메뉴를 선택하세요."
  if (v.url && !EXTERNAL_URL.test(v.url)) errors.url = "http:// 또는 https://로 시작해야 합니다."

  return errors
}
