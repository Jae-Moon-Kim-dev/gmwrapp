// 메뉴별 권한 규칙. 관리자 화면(클라이언트)과 서버가 같은 규칙을 씁니다. ("server-only" 아님)
//
// menu_roles의 can_read / can_write / can_admin을 단계 하나로 다룹니다.
//   0 권한없음 → 1 읽기 → 2 쓰기(읽기 포함) → 3 관리(읽기·쓰기 포함)
// "읽기 없이 쓰기" 같은 조합이 생기지 않도록 화면에서는 단계만 고릅니다.
// admin 역할은 DB(has_menu_permission)에서 항상 모든 권한이라 설정 대상이 아닙니다.

export type PermissionLevel = 0 | 1 | 2 | 3

export const PERMISSION_LEVELS: { value: PermissionLevel; label: string }[] = [
  { value: 0, label: "권한없음" },
  { value: 1, label: "읽기" },
  { value: 2, label: "쓰기" },
  { value: 3, label: "관리" },
]

export type PermissionFlags = { can_read: boolean; can_write: boolean; can_admin: boolean }

/** DB 값 → 단계. 읽기 없이 쓰기만 켜진 이상한 행은 읽기가 없으므로 0으로 봅니다. */
export function levelOf(flags: PermissionFlags | undefined): PermissionLevel {
  if (!flags?.can_read) return 0
  if (!flags.can_write) return 1
  if (!flags.can_admin) return 2
  return 3
}

/** 단계 → DB 값 */
export function flagsOf(level: PermissionLevel): PermissionFlags {
  return { can_read: level >= 1, can_write: level >= 2, can_admin: level >= 3 }
}

/** 역할별로 줄 수 있는 최대 단계. 방문자(guest, 비로그인 포함)는 글을 쓸 수 없으므로 읽기까지. */
export function maxLevelFor(roleCode: string): PermissionLevel {
  return roleCode === "guest" ? 1 : 3
}

/** 관리자가 새 메뉴를 만들 때 자동으로 넣는 권한 (메뉴 그룹은 제외) */
export const DEFAULT_LEVELS: Record<string, PermissionLevel> = {
  guest: 1,
  member: 2,
}

export function isPermissionLevel(v: unknown): v is PermissionLevel {
  return v === 0 || v === 1 || v === 2 || v === 3
}
