import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"
import Container from "@mui/material/Container"
import { getMenuByPath } from "@/lib/menus"
import { getPost } from "@/lib/posts"
import { getAttachments } from "@/lib/files"
import { canEditPost, getMenuPermission } from "@/lib/permissions"
import { toEditorHtml } from "@/lib/html"
import PageHeader from "@/components/board/PageHeader"
import Loading from "@/components/board/Loading"
import PostForm from "../../_components/PostForm"

// 글 수정: /{그룹}/{메뉴}/{글 id}/edit (작성자 본인 또는 메뉴 관리 권한)
export const metadata: Metadata = { title: "글 수정" }

export default function EditPostPage({ params }: PageProps<"/[section]/[slug]/[postId]/edit">) {
  return (
    <Suspense fallback={<Container maxWidth="md" sx={{ py: 5 }}><Loading /></Container>}>
      <EditForm params={params} />
    </Suspense>
  )
}

async function EditForm({ params }: { params: PageProps<"/[section]/[slug]/[postId]/edit">["params"] }) {
  const { section, slug, postId } = await params
  const found = await getMenuByPath(section, slug)
  const id = Number(postId)
  if (!found || !Number.isInteger(id)) notFound()

  const post = await getPost(id)
  if (!post || post.menu_id !== found.menu.id) notFound()

  const postPath = `/${section}/${slug}/${post.id}`
  const perm = await getMenuPermission(post.menu_id)
  if (!perm.user) redirect(`/login?next=${encodeURIComponent(`${postPath}/edit`)}`)
  if (!canEditPost(perm, post)) redirect(postPath)

  const attachments = await getAttachments(post.id)

  return (
    <>
      <PageHeader group={found.group.name} title={found.menu.name} />
      <Container maxWidth="md" sx={{ py: 5 }}>
        <PostForm
          menuId={found.menu.id}
          cancelHref={postPath}
          canNotice={perm.admin}
          post={{
            id: post.id,
            title: post.title,
            content: toEditorHtml(post.content),
            isNotice: post.is_notice,
            attachments,
          }}
        />
      </Container>
    </>
  )
}
