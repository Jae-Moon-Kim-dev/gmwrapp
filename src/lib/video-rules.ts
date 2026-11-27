// 본문 영상 임베드 규칙 (YouTube, Vimeo만). 에디터(클라이언트)와 서버 sanitize가 같은 규칙을 씁니다.
// 다른 사이트의 iframe은 피싱·악성 페이지를 글 안에 띄울 수 있어 허용하지 않습니다.

/** iframe allow 속성 (자동재생은 사용자가 누를 때만, 전체화면 허용) */
export const EMBED_ALLOW = "autoplay; fullscreen; picture-in-picture; encrypted-media"

const QUERY = String.raw`(\?[\w=&%.-]*)?`
const ALLOWED_SRC = [
  new RegExp(String.raw`^https://www\.youtube(-nocookie)?\.com/embed/[\w-]{11}${QUERY}$`),
  new RegExp(String.raw`^https://player\.vimeo\.com/video/\d+${QUERY}$`),
]

/** iframe src가 허용된 영상 주소인지 */
export function isAllowedEmbedSrc(src: string) {
  return ALLOWED_SRC.some((re) => re.test(src))
}

/**
 * 사용자가 붙여넣은 영상 주소 → 임베드 주소. 지원하지 않는 주소면 null
 * YouTube: watch?v=, youtu.be/, shorts/, live/, embed/  → youtube-nocookie.com/embed/{id} (재생 전 추적 쿠키 없음)
 * Vimeo:   vimeo.com/{id}, vimeo.com/{id}/{hash}(비공개 링크), 채널 주소, player.vimeo.com/video/{id}?h=
 */
export function toEmbedUrl(input: string): string | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null
  const host = url.hostname.replace(/^(www|m)\./, "")

  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    let id: string | null = null
    if (host === "youtu.be") id = url.pathname.split("/")[1] ?? null
    else if (url.pathname === "/watch") id = url.searchParams.get("v")
    else id = url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1] ?? null
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = url.pathname.match(/\/(\d{5,})(?:\/([0-9a-f]{6,}))?\/?$/)
    if (!m) return null
    const hash = m[2] ?? url.searchParams.get("h")
    return `https://player.vimeo.com/video/${m[1]}${hash && /^[0-9a-f]+$/.test(hash) ? `?h=${hash}` : ""}`
  }

  return null
}
