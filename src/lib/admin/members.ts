// 회원 조회 / 역할 변경 (관리자 전용)
// 회원 삭제는 하지 않습니다. 사이트 이용을 막으려면 역할을 guest로 바꿉니다.
import "server-only"
import { createClient } from "@/lib/supabase/server"
import { requireAdmin } from "@/lib/auth"
import type { Tables } from "@/types/database"

export type Role = Pick<Tables<"roles">, "id" | "code" | "name">
export type Member = { id: string; email: string; role_id: number; created_at: string }

/** 역할 목록 (id 순) */
export async function getRoles(): Promise<Role[]> {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase.from("roles").select("id, code, name").order("id")
  if (error) throw new Error(`역할 조회 실패: ${error.message}`)
  return data
}

/**
 * 전체 회원 (가입 최신순).
 * 교회 회원 수가 많지 않아 한 번에 가져오고, 검색/페이지는 화면에서 나눕니다.
 *
 * 이메일은 auth.users에만 있어서 DB 함수 admin_list_members()로 읽습니다.
 * profiles는 누구나 읽을 수 있으므로 이메일을 profiles에 복사하지 않습니다. (함수는 관리자가 아니면 에러)
 */
export async function getMembers(): Promise<Member[]> {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("admin_list_members")
  if (error) throw new Error(`회원 조회 실패: ${error.message}`)
  return data
}

/**
 * 선택한 회원들의 역할을 바꿉니다.
 * 관리자가 실수로 자기 권한을 잃지 않도록 본인은 바꿀 수 없습니다.
 * (본인이 항상 admin으로 남으므로 관리자가 0명이 되는 일도 없습니다.)
 */
export async function updateMemberRoles(memberIds: string[], roleId: number) {
  const user = await requireAdmin()
  if (memberIds.includes(user.id)) throw new Error("본인의 역할은 바꿀 수 없습니다.")

  const supabase = await createClient()
  const { data: role } = await supabase.from("roles").select("id").eq("id", roleId).maybeSingle()
  if (!role) throw new Error("없는 역할입니다.")

  const { data, error } = await supabase
    .from("profiles")
    .update({ role_id: roleId })
    .in("id", memberIds)
    .select("id")
  if (error) throw new Error(`역할 변경 실패: ${error.message}`)

  // RLS에 막히면 에러 없이 0건이 바뀌므로 건수로 확인합니다.
  if (data.length !== memberIds.length) {
    throw new Error(`${memberIds.length}명 중 ${data.length}명만 변경되었습니다. profiles 수정 권한(RLS)을 확인해 주세요.`)
  }
}
