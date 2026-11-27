"use server"

// 게시판 Server Action: 입력 검사 → 권한 확인 → src/lib 호출 → 이동
// 화면에서 넘어온 값(메뉴 id, 공지 여부, 파일 id 등)은 믿지 않고 여기서 다시 확인합니다.
import { redirect } from "next/navigation"
import { getMenuById, type MenuType } from "@/lib/menus"
import { canEditPost, getMenuPermission } from "@/lib/permissions"
import { createPost, deletePost, getPost, savePageContent, updatePost } from "@/lib/posts"
import { attachFiles, createUpload, deleteObjects, getPostFileKeys, removePostFiles } from "@/lib/files"
import { fileIdsInHtml, isEmptyHtml, sanitizePostHtml } from "@/lib/html"
import { checkFile, MAX_ATTACHMENTS, type FileKind } from "@/lib/file-rules"

export type ActionResult = { ok: true } | { ok: false; message: string }
export type UploadResult =
  | { ok: true; fileId: number; uploadUrl: string; contentType: string }
  | { ok: false; message: string }

const POST_MENU_TYPES: MenuType[] = ["board", "gallery", "sermon"]
const TITLE_MAX = 200

const isId = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0

function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : "처리 중 오류가 발생했습니다."
}

/** 업로드 준비: 그 메뉴에 글을 쓸 수 있는 사람만 (page 메뉴는 관리 권한) */
export async function prepareUploadAction(
  menuId: number,
  kind: FileKind,
  file: { name: string; type: string; size: number }
): Promise<UploadResult> {
  if (!isId(menuId) || (kind !== "image" && kind !== "attachment")) return { ok: false, message: "잘못된 요청입니다." }
  if (typeof file?.name !== "string" || typeof file.type !== "string" || typeof file.size !== "number") {
    return { ok: false, message: "파일 정보가 올바르지 않습니다." }
  }

  const found = await getMenuById(menuId)
  if (!found) return { ok: false, message: "메뉴를 찾을 수 없습니다." }
  const perm = await getMenuPermission(menuId)
  const allowed = found.menu.menu_type === "page" ? perm.admin : perm.write
  if (!perm.user || !allowed) return { ok: false, message: "파일을 올릴 권한이 없습니다." }

  const problem = checkFile(kind, file)
  if (problem) return { ok: false, message: problem }

  try {
    const { id, uploadUrl, contentType } = await createUpload(perm.user.id, kind, {
      name: file.name.slice(0, 200),
      type: file.type,
      size: file.size,
    })
    return { ok: true, fileId: id, uploadUrl, contentType }
  } catch (e) {
    return { ok: false, message: errorMessage(e) }
  }
}

export type SavePostInput = {
  menuId: number
  postId: number | null // null이면 새 글
  title: string
  content: string
  isNotice: boolean
  attachmentIds: number[] // 이번에 새로 올린 첨부파일
  removedAttachmentIds: number[] // 수정 시 지운 기존 첨부파일
}

/** 글 등록/수정. 성공하면 글 상세로 이동 */
export async function savePostAction(input: SavePostInput): Promise<ActionResult> {
  const { menuId, postId } = input
  if (!isId(menuId) || (postId !== null && !isId(postId))) return { ok: false, message: "잘못된 요청입니다." }
  if (![input.attachmentIds, input.removedAttachmentIds].every((ids) => Array.isArray(ids) && ids.every(isId))) {
    return { ok: false, message: "첨부파일 값이 올바르지 않습니다." }
  }

  const title = typeof input.title === "string" ? input.title.trim() : ""
  if (!title) return { ok: false, message: "제목을 입력하세요." }
  if (title.length > TITLE_MAX) return { ok: false, message: `제목은 ${TITLE_MAX}자 이하로 입력하세요.` }

  const content = sanitizePostHtml(typeof input.content === "string" ? input.content : "")
  if (isEmptyHtml(content)) return { ok: false, message: "내용을 입력하세요." }

  const found = await getMenuById(menuId)
  if (!found || !POST_MENU_TYPES.includes(found.menu.menu_type as MenuType)) {
    return { ok: false, message: "글을 쓸 수 없는 메뉴입니다." }
  }
  const perm = await getMenuPermission(menuId)
  if (!perm.user) return { ok: false, message: "로그인이 필요합니다." }

  let savedId: number
  try {
    if (postId === null) {
      if (!perm.write) return { ok: false, message: "글을 쓸 권한이 없습니다." }
      if (input.attachmentIds.length > MAX_ATTACHMENTS) return { ok: false, message: `첨부파일은 ${MAX_ATTACHMENTS}개까지입니다.` }

      // 공지는 메뉴 관리 권한이 있을 때만
      savedId = await createPost(menuId, perm.user.id, { title, content, isNotice: perm.admin && !!input.isNotice })
    } else {
      const post = await getPost(postId)
      if (!post || post.menu_id !== menuId) return { ok: false, message: "글을 찾을 수 없습니다." }
      if (!canEditPost(perm, post)) return { ok: false, message: "글을 수정할 권한이 없습니다." }

      await updatePost(postId, { title, content, isNotice: perm.admin ? !!input.isNotice : post.is_notice })
      await removePostFiles(postId, { ids: input.removedAttachmentIds })
      // 본문에서 빠진 이미지 정리 (새로 넣은 이미지는 아래에서 연결)
      await removePostFiles(postId, { keepImageIds: fileIdsInHtml(content) })
      savedId = postId
    }

    await attachFiles(savedId, [...fileIdsInHtml(content), ...input.attachmentIds], perm.user.id)
  } catch (e) {
    return { ok: false, message: errorMessage(e) }
  }

  redirect(`${found.path}/${savedId}`)
}

/** 글 삭제. 성공하면 목록으로 이동 */
export async function deletePostAction(postId: number): Promise<ActionResult> {
  if (!isId(postId)) return { ok: false, message: "잘못된 요청입니다." }

  const post = await getPost(postId)
  if (!post) return { ok: false, message: "글을 찾을 수 없습니다." }
  const found = await getMenuById(post.menu_id)
  const perm = await getMenuPermission(post.menu_id)
  if (!canEditPost(perm, post)) return { ok: false, message: "글을 삭제할 권한이 없습니다." }

  try {
    // 글이 지워지면 files.post_id가 null이 되므로 키를 먼저 받아 둠
    const files = await getPostFileKeys(postId)
    await removePostFiles(postId, { ids: files.map((f) => f.id) })
    await deletePost(postId)
    // 권한상 DB 행을 못 지운 파일도 글이 없어졌으니 R2에서는 지움 (이미 지운 키는 R2에서 무시됨)
    await deleteObjects(files.map((f) => f.storage_key))
  } catch (e) {
    return { ok: false, message: errorMessage(e) }
  }

  redirect(found?.path ?? "/")
}

/** 'page' 메뉴(교회소개 등) 본문 저장. 메뉴 관리 권한 필요 */
export async function savePageAction(menuId: number, html: string): Promise<ActionResult> {
  if (!isId(menuId)) return { ok: false, message: "잘못된 요청입니다." }

  const found = await getMenuById(menuId)
  if (!found || found.menu.menu_type !== "page") return { ok: false, message: "페이지 메뉴가 아닙니다." }
  const perm = await getMenuPermission(menuId)
  if (!perm.user || !perm.admin) return { ok: false, message: "페이지를 수정할 권한이 없습니다." }

  const content = sanitizePostHtml(typeof html === "string" ? html : "")
  if (isEmptyHtml(content)) return { ok: false, message: "내용을 입력하세요." }

  try {
    const postId = await savePageContent(menuId, perm.user.id, found.menu.name, content)
    await removePostFiles(postId, { keepImageIds: fileIdsInHtml(content) })
    await attachFiles(postId, fileIdsInHtml(content), perm.user.id)
  } catch (e) {
    return { ok: false, message: errorMessage(e) }
  }

  redirect(found.path)
}
