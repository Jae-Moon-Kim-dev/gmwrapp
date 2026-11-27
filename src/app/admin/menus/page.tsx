import type { Metadata } from "next"
import AdminPage from "@/components/admin/AdminPage"
import { getAdminMenuTree } from "@/lib/admin/menus"
import MenuManager from "@/app/admin/menus/_components/MenuManager"

export const metadata: Metadata = { title: "메뉴 관리" }

export default function Page() {
  return (
    <AdminPage title="메뉴 관리" description="홈페이지 상단 메뉴와 각 메뉴의 화면 종류를 정합니다.">
      <MenuData />
    </AdminPage>
  )
}

// 조회는 AdminPage(권한 검사) 안쪽 컴포넌트에서 합니다.
async function MenuData() {
  const menus = await getAdminMenuTree()
  return <MenuManager menus={menus} />
}
