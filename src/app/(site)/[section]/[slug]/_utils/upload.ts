// 브라우저에서 파일 올리기: Server Action으로 서명 URL 받기 → R2에 직접 PUT
// (Server Action 본문 제한 1MB를 피하고 서버를 거치지 않도록 브라우저가 R2로 바로 보냅니다)
import { checkFile, fileUrl, type FileKind } from "@/lib/file-rules"
import { prepareUploadAction } from "./actions"

/** 올린 파일의 id를 돌려줍니다. 실패하면 사용자에게 보여줄 메시지로 throw */
export async function uploadFile(menuId: number, kind: FileKind, file: File) {
  const problem = checkFile(kind, file)
  if (problem) throw new Error(problem)

  const prepared = await prepareUploadAction(menuId, kind, { name: file.name, type: file.type, size: file.size })
  if (!prepared.ok) throw new Error(prepared.message)

  const res = await fetch(prepared.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": prepared.contentType },
    body: file,
  })
  if (!res.ok) throw new Error(`${file.name}: 업로드에 실패했습니다. (${res.status})`)

  return prepared.fileId
}

/** 에디터 본문 이미지용: 올리고 본문에 넣을 주소를 돌려줌 */
export async function uploadImage(menuId: number, file: File) {
  return fileUrl(await uploadFile(menuId, "image", file))
}
