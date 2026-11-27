// 에디터 영상 블록 (YouTube / Vimeo iframe)
// 저장되는 HTML: <div data-video><iframe src="..."></iframe></div>
// 서버 sanitize는 div를 지우고 허용된 iframe만 남깁니다. 다시 불러올 때는 iframe만 있어도 이 블록으로 인식합니다.
import { Node } from "@tiptap/react"
import { EMBED_ALLOW, isAllowedEmbedSrc } from "@/lib/video-rules"

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    video: {
      /** 허용된 임베드 주소(toEmbedUrl 결과)만 넣음 */
      setVideo: (src: string) => ReturnType
    }
  }
}

export const VideoEmbed = Node.create({
  name: "video",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return { src: { default: null } }
  },

  parseHTML() {
    return [
      {
        tag: "iframe[src]",
        getAttrs: (el) => {
          const src = (el as HTMLElement).getAttribute("src")
          return src && isAllowedEmbedSrc(src) ? { src } : false
        },
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      { "data-video": "" },
      [
        "iframe",
        {
          src: HTMLAttributes.src,
          allow: EMBED_ALLOW,
          allowfullscreen: "true",
          referrerpolicy: "strict-origin-when-cross-origin",
          loading: "lazy",
          title: "영상",
        },
      ],
    ]
  },

  addCommands() {
    return {
      setVideo:
        (src) =>
        ({ commands }) =>
          isAllowedEmbedSrc(src) && commands.insertContent({ type: this.name, attrs: { src } }),
    }
  },
})
