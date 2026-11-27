import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import EditIcon from "@mui/icons-material/Edit"
import NextLink from "@/components/ui/NextLink"
import { getPageContent } from "@/lib/posts"
import { getMenuPermission } from "@/lib/permissions"
import EmptyMessage from "./EmptyMessage"
import PostContent from "./PostContent"

// 교회소개처럼 글 목록 없이 본문 하나만 보여주는 메뉴. 메뉴 관리 권한이 있으면 수정 버튼 표시
export default async function PageContent({ menuId, basePath }: { menuId: number; basePath: string }) {
  const [page, perm] = await Promise.all([getPageContent(menuId), getMenuPermission(menuId)])

  return (
    <>
      {perm.admin && (
        <Box sx={{ textAlign: "right", mb: 2 }}>
          <Button component={NextLink} href={`${basePath}/edit`} variant="outlined" size="small" startIcon={<EditIcon />}>
            페이지 수정
          </Button>
        </Box>
      )}
      {page ? <PostContent content={page.content} /> : <EmptyMessage>준비 중인 페이지입니다.</EmptyMessage>}
    </>
  )
}
