// 게시글 본문 HTML 정리 (XSS 방지). 저장할 때와 화면에 그릴 때 모두 거칩니다.
import "server-only"
import sanitizeHtml from "sanitize-html"
import { FILE_URL_PATTERN } from "@/lib/file-rules"
import { EMBED_ALLOW, isAllowedEmbedSrc } from "@/lib/video-rules"

const OPTIONS: sanitizeHtml.IOptions = {
  // 에디터(Tiptap StarterKit + Image + VideoEmbed)가 만드는 태그만 허용
  allowedTags: [
    "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s",
    "blockquote", "ul", "ol", "li", "hr", "code", "pre", "a", "img", "iframe",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    img: ["src", "alt", "title"],
    ol: ["start"],
    iframe: ["src", "allow", "allowfullscreen", "referrerpolicy", "loading", "title"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  // 이미지는 우리 파일 주소(/file/123)나 https만, 영상은 https만
  allowedSchemesByTag: { img: ["https"], iframe: ["https"] },
  allowProtocolRelative: false,
  // iframe은 YouTube / Vimeo 플레이어만 (호스트 검사 + 아래 exclusiveFilter에서 경로까지 검사)
  allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com"],
  allowIframeRelativeUrls: false,
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer" }),
    // 붙여넣은 임베드 코드의 속성(style, width 등)은 버리고 정해진 속성만 붙임
    iframe: (tagName, attribs) => ({
      tagName,
      attribs: {
        src: attribs.src ?? "",
        allow: EMBED_ALLOW,
        allowfullscreen: "true",
        referrerpolicy: "strict-origin-when-cross-origin",
        loading: "lazy",
        title: attribs.title || "영상",
      },
    }),
  },
  exclusiveFilter: (frame) => frame.tag === "iframe" && !isAllowedEmbedSrc(frame.attribs.src ?? ""),
}

export function sanitizePostHtml(html: string) {
  return sanitizeHtml(html, OPTIONS)
}

/** 태그가 하나도 없는 예전 글(일반 텍스트)인지 */
export function isPlainText(content: string) {
  return !/<[a-z][\s\S]*>/i.test(content)
}

/** 내용이 비었는지 (<p></p>, 공백만 있는 경우 포함, 이미지·영상만 있으면 내용 있음) */
export function isEmptyHtml(html: string) {
  if (/<(img|iframe)\s/i.test(html)) return false
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).replace(/&nbsp;|\s/g, "") === ""
}

/** 에디터에 넣을 HTML. 예전 일반 텍스트 글은 줄마다 문단으로 바꿔 줄바꿈을 지킵니다. */
export function toEditorHtml(content: string | null) {
  const text = content ?? ""
  if (!isPlainText(text)) return text
  const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  return text
    .split(/\r?\n/)
    .map((line) => `<p>${escape(line)}</p>`)
    .join("")
}

/** 본문에 들어간 이미지 파일 id 목록 */
export function fileIdsInHtml(html: string) {
  return [...new Set([...html.matchAll(FILE_URL_PATTERN)].map((m) => Number(m[1])))]
}
