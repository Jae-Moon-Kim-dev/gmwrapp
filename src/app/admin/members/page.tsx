import type { Metadata } from "next"
import AdminPage from "@/components/admin/AdminPage"
import { requireAdmin } from "@/lib/auth"
import { getMembers, getRoles } from "@/lib/admin/members"
import MemberManager from "@/app/admin/members/_components/MemberManager"

export const metadata: Metadata = { title: "회원 관리" }

// ?role=guest 처럼 역할 코드를 주면 그 역할로 걸러서 엽니다. (대시보드 "승인 대기"에서 사용)
export default function Page({ searchParams }: PageProps<"/admin/members">) {
  return (
    <AdminPage
      title="회원 관리"
      description="회원의 역할을 정합니다. 새로 가입한 회원은 방문자(승인 대기)로 시작하며, 교인으로 바꾸면 승인됩니다."
    >
      <MemberData searchParams={searchParams} />
    </AdminPage>
  )
}

// 조회는 AdminPage(권한 검사) 안쪽 컴포넌트에서 합니다.
async function MemberData({ searchParams }: { searchParams: PageProps<"/admin/members">["searchParams"] }) {
  const [user, members, roles, { role }] = await Promise.all([requireAdmin(), getMembers(), getRoles(), searchParams])
  const initialRoleId = roles.find((r) => r.code === role)?.id ?? null
  return <MemberManager members={members} roles={roles} currentUserId={user.id} initialRoleId={initialRoleId} />
}
