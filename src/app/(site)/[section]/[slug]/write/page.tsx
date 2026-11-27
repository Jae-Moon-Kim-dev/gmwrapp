import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"
import Container from "@mui/material/Container"
import { getMenuByPath } from "@/lib/menus"
import { getMenuPermission } from "@/lib/permissions"
import PageHeader from "@/components/board/PageHeader"
import Loading from "@/components/board/Loading"
import PostForm from "../_components/PostForm"

// 글쓰기: /{그룹}/{메뉴}/write
export const metadata: Metadata = { title: "글쓰기" }

export default function WritePage({ params }: PageProps<"/[section]/[slug]/write">) {
  return (
    <Suspense fallback={<Container maxWidth="md" sx={{ py: 5 }}><Loading /></Container>}>
      <WriteForm params={params} />
    </Suspense>
  )
}

async function WriteForm({ params }: { params: PageProps<"/[section]/[slug]/write">["params"] }) {
  const { section, slug } = await params
  const found = await getMenuByPath(section, slug)
  if (!found || found.menu.menu_type === "page" || found.menu.menu_type === "group") notFound()

  const basePath = `/${section}/${slug}`
  const perm = await getMenuPermission(found.menu.id)
  if (!perm.user) redirect(`/login?next=${encodeURIComponent(`${basePath}/write`)}`)
  if (!perm.write) redirect(basePath)

  return (
    <>
      <PageHeader group={found.group.name} title={found.menu.name} />
      <Container maxWidth="md" sx={{ py: 5 }}>
        <PostForm menuId={found.menu.id} cancelHref={basePath} canNotice={perm.admin} />
      </Container>
    </>
  )
}
