import Grid from "@mui/material/Grid"
import Paper from "@mui/material/Paper"
import Stack from "@mui/material/Stack"
import Typography from "@mui/material/Typography"
import Alert from "@mui/material/Alert"
import Button from "@mui/material/Button"
import List from "@mui/material/List"
import ListItem from "@mui/material/ListItem"
import ListItemButton from "@mui/material/ListItemButton"
import ListItemText from "@mui/material/ListItemText"
import Chip from "@mui/material/Chip"
import NextLink from "@/components/ui/NextLink"
import AdminPage from "@/components/admin/AdminPage"
import { getDashboard, type RecentPost } from "@/lib/admin/dashboard"
import { formatDate } from "@/lib/format"

// 대시보드: 승인 대기(있을 때만) / 회원·게시글 수 / 최근 글
export default function AdminDashboardPage() {
  return (
    <AdminPage title="대시보드">
      <DashboardData />
    </AdminPage>
  )
}

// 조회는 AdminPage(권한 검사) 안쪽 컴포넌트에서 합니다.
async function DashboardData() {
  const d = await getDashboard()

  return (
    <Stack spacing={2} sx={{ mt: 3 }}>
      {d.pendingCount > 0 && (
        <Alert
          severity="warning"
          action={
            <Button color="inherit" size="small" component={NextLink} href="/admin/members?role=guest">
              회원 관리
            </Button>
          }
        >
          승인 대기 회원이 <b>{d.pendingCount}명</b> 있습니다. 역할을 교인으로 바꾸면 승인됩니다.
        </Alert>
      )}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <StatCard label="회원" value={`${d.memberTotal}명`} href="/admin/members">
            {d.membersByRole.map(({ role, count }) => `${role.name} ${count}`).join(" · ")}
          </StatCard>
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <StatCard label="게시글" value={`${d.postTotal}개`}>
            최근 {d.recentDays}일 {d.postRecentCount}개
          </StatCard>
        </Grid>
      </Grid>

      <Paper variant="outlined">
        <Typography sx={{ px: 2, pt: 2, fontWeight: 700 }}>최근 글</Typography>
        {d.recentPosts.length === 0 ? (
          <Typography sx={{ p: 2, color: "text.disabled" }}>아직 글이 없습니다.</Typography>
        ) : (
          <List dense>
            {d.recentPosts.map((post) => (
              <RecentPostItem key={post.id} post={post} />
            ))}
          </List>
        )}
      </Paper>
    </Stack>
  )
}

function StatCard({
  label,
  value,
  href,
  children,
}: {
  label: string
  value: string
  href?: string
  children: React.ReactNode
}) {
  return (
    <Paper variant="outlined" sx={{ p: 2, height: "100%" }}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>{label}</Typography>
        {href && (
          <Button size="small" component={NextLink} href={href}>
            관리
          </Button>
        )}
      </Stack>
      <Typography variant="h5" sx={{ fontWeight: 700, color: "primary.main" }}>{value}</Typography>
      <Typography variant="body2" sx={{ mt: 0.5, color: "text.secondary" }}>{children}</Typography>
    </Paper>
  )
}

function RecentPostItem({ post }: { post: RecentPost }) {
  const text = (
    <ListItemText
      primary={
        <>
          <Chip label={post.menuName} size="small" variant="outlined" sx={{ mr: 1 }} />
          {post.title}
        </>
      }
      secondary={`${post.author} · ${formatDate(post.createdAt)}`}
    />
  )

  // 메뉴 주소를 만들 수 없으면(삭제된 메뉴 등) 링크 없이 보여줍니다.
  return post.href ? (
    <ListItemButton component={NextLink} href={post.href}>
      {text}
    </ListItemButton>
  ) : (
    <ListItem>{text}</ListItem>
  )
}
