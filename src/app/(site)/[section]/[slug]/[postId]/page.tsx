import { notFound } from "next/navigation"
import { Suspense } from "react"
import Container from "@mui/material/Container"
import Box from "@mui/material/Box"
import Stack from "@mui/material/Stack"
import Typography from "@mui/material/Typography"
import Button from "@mui/material/Button"
import Chip from "@mui/material/Chip"
import NextLink from "@/components/ui/NextLink"
import { getMenuByPath } from "@/lib/menus"
import { getAuthorNames, getPost, increaseViewCount } from "@/lib/posts"
import { getAttachments } from "@/lib/files"
import { canEditPost, getMenuPermission } from "@/lib/permissions"
import { formatDate } from "@/lib/format"
import PageHeader from "@/components/board/PageHeader"
import PostContent from "@/components/board/PostContent"
import Attachments from "@/components/board/Attachments"
import Loading from "@/components/board/Loading"
import DeletePostButton from "../_components/DeletePostButton"

export default async function PostPage({ params }: PageProps<"/[section]/[slug]/[postId]">) {
  return (
    <Suspense fallback={<Container maxWidth="md" sx={{ py: 5 }}><Loading /></Container>}>
      <PostDetail params={params} />
    </Suspense>
  )
}

async function PostDetail({ params }: { params: PageProps<"/[section]/[slug]/[postId]">["params"] }) {
  const { section, slug, postId } = await params
  const found = await getMenuByPath(section, slug)
  const id = Number(postId)
  if (!found || !Number.isInteger(id)) notFound()

  // 권한이 없거나 다른 메뉴의 글이면 404
  const post = await getPost(id)
  if (!post || post.menu_id !== found.menu.id) notFound()

  const basePath = `/${section}/${slug}`
  const [, authors, attachments, perm] = await Promise.all([
    increaseViewCount(post.id),
    getAuthorNames([post.user_id]),
    getAttachments(post.id),
    getMenuPermission(post.menu_id),
  ])

  return (
    <>
      <PageHeader group={found.group.name} title={found.menu.name} />
      <Container maxWidth="md" component="article" sx={{ py: 5 }}>
        <Box sx={{ borderTop: 2, borderBottom: 1, borderColor: "divider", borderTopColor: "primary.main", py: 2.5 }}>
          <Typography variant="h5" component="h2">
            {post.is_notice && <Chip label="공지" size="small" color="secondary" sx={{ mr: 1, verticalAlign: "middle" }} />}
            {post.title}
          </Typography>
          <Typography variant="body2" sx={{ mt: 1, color: "text.secondary" }}>
            {post.user_id ? authors.get(post.user_id) : "-"} · {formatDate(post.created_at)} · 조회{" "}
            {post.view_count + 1}
          </Typography>
        </Box>

        <PostContent content={post.content} sx={{ minHeight: 160, py: 4 }} />
        <Attachments files={attachments} />

        <Stack direction="row" spacing={1} sx={{ mt: 3, pt: 3, borderTop: 1, borderColor: "divider", justifyContent: "flex-end" }}>
          {canEditPost(perm, post) && (
            <>
              <Button component={NextLink} href={`${basePath}/${post.id}/edit`} variant="outlined">
                수정
              </Button>
              <DeletePostButton postId={post.id} />
            </>
          )}
          <Button component={NextLink} href={basePath} variant="contained">
            목록
          </Button>
        </Stack>
      </Container>
    </>
  )
}
