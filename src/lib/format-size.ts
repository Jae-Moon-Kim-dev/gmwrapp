// 파일 크기 표시 (클라이언트/서버 공용)
export function formatSize(bytes: number | null) {
  if (bytes == null) return "-"
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`
}
