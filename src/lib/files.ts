// 첨부파일 / 본문 이미지 (DB files + Cloudflare R2)
// files 행의 읽기 권한은 RLS가 판단합니다: 글에 연결된 파일은 그 글을 읽을 수 있으면, 연결 전 파일은 올린 사람만.
import "server-only"
import { createClient } from "@/lib/supabase/server"
import { createDownloadUrl, createUploadUrl, deleteObject, makeStorageKey } from "@/lib/r2"
import { contentTypeOf, type FileKind } from "@/lib/file-rules"

export type PostFile = { id: number; original_name: string | null; size: number | null }

/**
 * 업로드 준비: files 행을 먼저 만들고(post_id 없음) 브라우저가 올릴 서명 URL을 돌려줍니다.
 * 권한/형식 검사는 호출하는 Server Action에서 합니다.
 * 글 저장 전에 화면을 떠나면 post_id 없는 행이 남습니다 (REVIEW.md 참고).
 */
export async function createUpload(
  userId: string,
  kind: FileKind,
  file: { name: string; type: string; size: number }
) {
  const supabase = await createClient()
  const contentType = contentTypeOf(file.type)
  const key = makeStorageKey(kind === "image" ? "images" : "attachments", file.name)

  const { data, error } = await supabase
    .from("files")
    .insert({
      storage_key: key,
      category: kind,
      original_name: file.name,
      mime_type: contentType,
      size: file.size,
      uploaded_by: userId,
    })
    .select("id")
    .single()
  if (error) throw new Error(`파일 등록 실패: ${error.message}`)

  return { id: data.id, uploadUrl: await createUploadUrl(key, contentType), contentType }
}

/** 보기/다운로드용 서명 URL. 볼 권한이 없거나 없는 파일이면 null */
export async function getFileUrl(fileId: number, download: boolean) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("files")
    .select("storage_key, original_name, category")
    .eq("id", fileId)
    .maybeSingle()
  if (!data) return null

  // 첨부파일은 항상 다운로드로 (브라우저에서 html/svg 등을 바로 열지 않도록)
  const asAttachment = download || data.category !== "image"
  return createDownloadUrl(data.storage_key, {
    downloadName: asAttachment ? (data.original_name ?? "file") : undefined,
  })
}

/** 글의 첨부파일 목록 (본문 이미지는 제외) */
export async function getAttachments(postId: number): Promise<PostFile[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("files")
    .select("id, original_name, size")
    .eq("post_id", postId)
    .eq("category", "attachment")
    .order("id")
  if (error) throw new Error(`첨부파일 조회 실패: ${error.message}`)
  return data
}

/** 아직 글에 연결되지 않은 내 파일을 글에 연결 */
export async function attachFiles(postId: number, fileIds: number[], userId: string) {
  if (fileIds.length === 0) return
  const supabase = await createClient()
  const { error } = await supabase
    .from("files")
    .update({ post_id: postId })
    .in("id", fileIds)
    .is("post_id", null)
    .eq("uploaded_by", userId)
  if (error) throw new Error(`파일 연결 실패: ${error.message}`)
}

/**
 * 글에 연결된 파일 중 일부 삭제 (DB 행 → R2 객체 순서).
 * RLS상 지울 수 있는 행(올린 사람, 사이트 관리자)만 지워지고, 지워진 행의 R2 객체만 삭제합니다.
 */
export async function removePostFiles(postId: number, filter: { ids?: number[]; keepImageIds?: number[] }) {
  const supabase = await createClient()
  let query = supabase.from("files").delete().eq("post_id", postId)

  if (filter.ids) {
    if (filter.ids.length === 0) return
    query = query.in("id", filter.ids)
  } else if (filter.keepImageIds) {
    // 본문에서 빠진 이미지만
    query = query.eq("category", "image")
    if (filter.keepImageIds.length > 0) query = query.not("id", "in", `(${filter.keepImageIds.join(",")})`)
  }

  const { data, error } = await query.select("storage_key")
  if (error) throw new Error(`파일 삭제 실패: ${error.message}`)
  await deleteObjects(data.map((f) => f.storage_key))
}

/** 글 삭제 전에 그 글의 파일 키 목록을 받아 둡니다 (글이 지워지면 post_id가 null이 되어 못 찾음) */
export async function getPostFileKeys(postId: number) {
  const supabase = await createClient()
  const { data, error } = await supabase.from("files").select("id, storage_key").eq("post_id", postId)
  if (error) throw new Error(`파일 조회 실패: ${error.message}`)
  return data
}

/** R2 객체 삭제. 하나가 실패해도 나머지는 진행합니다 (객체가 남는 건 치명적이지 않음). */
export async function deleteObjects(keys: string[]) {
  const results = await Promise.allSettled(keys.map((key) => deleteObject(key)))
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error(`R2 삭제 실패: ${keys[i]}`, r.reason)
  })
}
