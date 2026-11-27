import type { Metadata } from "next"
import AdminPage from "@/components/admin/AdminPage"
import { getPermissionTable } from "@/lib/admin/permissions"
import PermissionManager from "@/app/admin/permissions/_components/PermissionManager"

export const metadata: Metadata = { title: "메뉴별 권한" }

export default function Page() {
  return (
    <AdminPage
      title="메뉴별 권한"
      description="역할별로 메뉴의 권한 단계를 정합니다. 관리자는 항상 모든 권한을 가지며, 방문자는 비로그인 사용자도 포함합니다."
    >
      <PermissionData />
    </AdminPage>
  )
}

// 조회는 AdminPage(권한 검사) 안쪽 컴포넌트에서 합니다.
async function PermissionData() {
  const { roles, rows } = await getPermissionTable()
  return <PermissionManager roles={roles} rows={rows} />
}
