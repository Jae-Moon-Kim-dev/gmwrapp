import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"
import Container from "@mui/material/Container"
import { getMenuByPath } from "@/lib/menus"
import { getPageContent } from "@/lib/posts"
import { getMenuPermission } from "@/lib/permissions"
import { toEditorHtml } from "@/lib/html"
import PageHeader from "@/components/board/PageHeader"
import Loading from "@/components/board/Loading"
import PageEditor from "../_components/PageEditor"

// 'page' 메뉴(교회소개 등) 본문 수정: /{그룹}/{메뉴}/edit (메뉴 관리 권한)
export const metadata: Metadata = { title: "페이지 수정" }

export default function EditPagePage({ params }: PageProps<"/[section]/[slug]/edit">) {
  return (
    <Suspense fallback={<Container maxWidth="lg" sx={{ py: 5 }}><Loading /></Container>}>
      <EditForm params={params} />
    </Suspense>
  )
}

async function EditForm({ params }: { params: PageProps<"/[section]/[slug]/edit">["params"] }) {
  const { section, slug } = await params
  const found = await getMenuByPath(section, slug)
  if (!found || found.menu.menu_type !== "page") notFound()

  const basePath = `/${section}/${slug}`
  const perm = await getMenuPermission(found.menu.id)
  if (!perm.user) redirect(`/login?next=${encodeURIComponent(`${basePath}/edit`)}`)
  if (!perm.admin) redirect(basePath)

  const page = await getPageContent(found.menu.id)

  return (
    <>
      <PageHeader group={found.group.name} title={`${found.menu.name} 수정`} />
      <Container maxWidth="lg" sx={{ py: 5 }}>
        <PageEditor
          menuId={found.menu.id}
          initialHtml={toEditorHtml(page?.content ?? null)}
          cancelHref={basePath}
        />
      </Container>
    </>
  )
}
