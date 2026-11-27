// 게시글 조회 / 저장
// 읽기·쓰기 권한은 DB의 RLS(menu_roles)가 판단하므로, 로그인 쿠키를 가진 클라이언트로 읽고 씁니다.
import "server-only"
import { createClient } from "@/lib/supabase/server"

export const PAGE_SIZE = 15

export async function getPosts(menuId: number, page = 1) {
  const supabase = await createClient()
  const from = (page - 1) * PAGE_SIZE

  const { data, count, error } = await supabase
    .from("posts")
    .select("id, title, is_notice, view_count, created_at, user_id", { count: "exact" })
    .eq("menu_id", menuId)
    .order("is_notice", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1)

  if (error) throw new Error(`게시글 목록 조회 실패: ${error.message}`)
  return { posts: data, total: count ?? 0 }
}

export async function getPost(postId: number) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("id", postId)
    .maybeSingle()

  if (error) throw new Error(`게시글 조회 실패: ${error.message}`)
  return data
}

/** 'page' 메뉴(교회소개 등)는 그 메뉴의 최신 글 1개를 본문으로 씁니다. */
export async function getPageContent(menuId: number) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("posts")
    .select("id, title, content, updated_at")
    .eq("menu_id", menuId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw new Error(`페이지 조회 실패: ${error.message}`)
  return data
}

export async function increaseViewCount(postId: number) {
  const supabase = await createClient()
  await supabase.rpc("increment_post_view", { p_post_id: postId })
}

/**
 * 작성자 표시 이름 목록 (user_id → 표시 이름)
 * 관리자(admin 역할)가 쓴 글은 이름 대신 "관리자"로 표시합니다.
 * 역할은 화면을 그리는 시점 기준이라, 관리자에서 해제되면 예전 글도 이름으로 바뀝니다.
 */
export async function getAuthorNames(userIds: (string | null)[]) {
  const ids = [...new Set(userIds.filter((id): id is string => !!id))]
  if (ids.length === 0) return new Map<string, string>()

  const supabase = await createClient()
  const { data } = await supabase.from("profiles").select("id, name, roles(code)").in("id", ids)
  return new Map(
    (data ?? []).map((p) => [p.id, p.roles?.code === "admin" ? "관리자" : (p.name ?? "이름없음")])
  )
}

// ── 저장 (검사는 Server Action에서, 권한은 RLS가 최종 판단) ──

export type PostInput = { title: string; content: string; isNotice: boolean }

export async function createPost(menuId: number, userId: string, input: PostInput) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("posts")
    .insert({
      menu_id: menuId,
      user_id: userId,
      title: input.title,
      content: input.content,
      is_notice: input.isNotice,
    })
    .select("id")
    .single()

  if (error) throw new Error(`글 저장 실패: ${error.message}`)
  return data.id
}

export async function updatePost(postId: number, input: PostInput) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("posts")
    .update({ title: input.title, content: input.content, is_notice: input.isNotice })
    .eq("id", postId)
    .select("id")

  if (error) throw new Error(`글 수정 실패: ${error.message}`)
  // RLS에 막히면 에러 없이 0건이 됩니다
  if (data.length === 0) throw new Error("글을 수정할 권한이 없습니다.")
}

export async function deletePost(postId: number) {
  const supabase = await createClient()
  const { data, error } = await supabase.from("posts").delete().eq("id", postId).select("id")

  if (error) throw new Error(`글 삭제 실패: ${error.message}`)
  if (data.length === 0) throw new Error("글을 삭제할 권한이 없습니다.")
}

/** 'page' 메뉴 본문 저장: 기존 글이 있으면 수정, 없으면 새로 만듦. 저장한 글 id 반환 */
export async function savePageContent(menuId: number, userId: string, title: string, content: string) {
  const current = await getPageContent(menuId)
  if (current) {
    await updatePost(current.id, { title, content, isNotice: false })
    return current.id
  }
  return createPost(menuId, userId, { title, content, isNotice: false })
}
