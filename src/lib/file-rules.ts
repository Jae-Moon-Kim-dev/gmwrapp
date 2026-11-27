// 업로드 파일 규칙. 글쓰기 화면(클라이언트)과 Server Action이 같은 규칙을 씁니다. ("server-only" 아님)

export type FileKind = "image" | "attachment"

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
export const MAX_ATTACHMENTS = 10

const IMAGE_EXTS = ["jpg", "jpeg", "png", "gif", "webp"]
// 이전 홈페이지에서 허용하던 형식 + 이미지, hwpx
const ATTACHMENT_EXTS = [
  ...IMAGE_EXTS,
  "zip", "nwc", "pdf", "hwp", "hwpx", "ppt", "pptx", "doc", "docx", "xls", "xlsx", "mp3",
]

export const ACCEPT: Record<FileKind, string> = {
  image: IMAGE_EXTS.map((e) => `.${e}`).join(","),
  attachment: ATTACHMENT_EXTS.map((e) => `.${e}`).join(","),
}

export function extOf(name: string) {
  const dot = name.lastIndexOf(".")
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : ""
}

/** hwp 등 브라우저가 형식을 모르는 파일은 빈 문자열이 오므로 기본값을 씁니다. (업로드 서명과 PUT 헤더가 같아야 함) */
export function contentTypeOf(type: string) {
  return type || "application/octet-stream"
}

/** 문제가 있으면 메시지, 없으면 null */
export function checkFile(kind: FileKind, file: { name: string; size: number }): string | null {
  const allowed = kind === "image" ? IMAGE_EXTS : ATTACHMENT_EXTS
  if (!allowed.includes(extOf(file.name))) {
    return kind === "image"
      ? `${file.name}: 이미지(jpg, png, gif, webp)만 올릴 수 있습니다.`
      : `${file.name}: 허용되지 않는 파일 형식입니다.`
  }
  if (file.size <= 0) return `${file.name}: 빈 파일입니다.`
  if (file.size > MAX_FILE_SIZE) return `${file.name}: 10MB 이하만 올릴 수 있습니다.`
  return null
}

/** 본문 HTML 안의 이미지 주소 형식. 저장 시 본문에서 쓰인 이미지 파일 id를 찾을 때 사용 */
export const fileUrl = (id: number) => `/file/${id}`
export const FILE_URL_PATTERN = /\/file\/(\d+)/g
