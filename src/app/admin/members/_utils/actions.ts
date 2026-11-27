"use server"

// 회원 관리 Server Action: 입력 검사 → src/lib/admin/members 호출 → 화면 다시 조회
import { refresh } from "next/cache"
import { requireAdmin } from "@/lib/auth"
import { updateMemberRoles } from "@/lib/admin/members"

export type MemberActionResult = { ok: true } | { ok: false; message: string }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function updateMemberRolesAction(memberIds: string[], roleId: number): Promise<MemberActionResult> {
  await requireAdmin()

  if (!Array.isArray(memberIds) || memberIds.length === 0) return { ok: false, message: "회원을 선택해 주세요." }
  if (!memberIds.every((id) => typeof id === "string" && UUID.test(id))) {
    return { ok: false, message: "회원 값이 올바르지 않습니다." }
  }
  if (!Number.isInteger(roleId)) return { ok: false, message: "역할을 선택해 주세요." }

  try {
    await updateMemberRoles([...new Set(memberIds)], roleId)
    refresh()
    return { ok: true }
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "저장 중 오류가 발생했습니다." }
  }
}
