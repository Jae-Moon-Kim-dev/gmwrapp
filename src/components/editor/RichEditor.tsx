"use client"

// 게시글 에디터 (Tiptap). HTML을 onChange로 넘겨줍니다.
// 이미지는 onUploadImage가 돌려준 주소(/file/123)로 본문에 넣습니다. 서버에서 다시 정리(sanitize)하므로
// 여기서 허용하는 서식은 lib/html.ts의 허용 태그와 맞춰야 합니다.
// allowSource면 HTML 소스 편집 모드(<> 버튼)를 보여줍니다. 소스에서 고친 HTML도 에디터로 돌아가거나 저장할 때
// 허용된 태그만 남습니다 (에디터가 모르는 태그는 에디터가, 위험한 태그는 서버 sanitize가 제거).
import { useState } from "react"
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Image from "@tiptap/extension-image"
import Box from "@mui/material/Box"
import Divider from "@mui/material/Divider"
import IconButton from "@mui/material/IconButton"
import Tooltip from "@mui/material/Tooltip"
import CircularProgress from "@mui/material/CircularProgress"
import FormatBoldIcon from "@mui/icons-material/FormatBold"
import FormatItalicIcon from "@mui/icons-material/FormatItalic"
import FormatUnderlinedIcon from "@mui/icons-material/FormatUnderlined"
import StrikethroughSIcon from "@mui/icons-material/StrikethroughS"
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted"
import FormatListNumberedIcon from "@mui/icons-material/FormatListNumbered"
import FormatQuoteIcon from "@mui/icons-material/FormatQuote"
import HorizontalRuleIcon from "@mui/icons-material/HorizontalRule"
import LinkIcon from "@mui/icons-material/Link"
import ImageIcon from "@mui/icons-material/Image"
import UndoIcon from "@mui/icons-material/Undo"
import RedoIcon from "@mui/icons-material/Redo"
import CodeIcon from "@mui/icons-material/Code"
import SmartDisplayIcon from "@mui/icons-material/SmartDisplay"
import { ACCEPT } from "@/lib/file-rules"
import { toEmbedUrl } from "@/lib/video-rules"
import { VideoEmbed } from "./VideoEmbed"
import { contentSx } from "./contentStyles"

type Props = {
  initialHtml?: string
  onChange: (html: string) => void
  /** 이미지 파일을 올리고 본문에 넣을 주소를 돌려줌. 실패하면 throw (메시지는 onError로) */
  onUploadImage: (file: File) => Promise<string>
  onError?: (message: string) => void
  minHeight?: number
  /** HTML 소스 편집 모드 버튼 표시 (관리자용) */
  allowSource?: boolean
}

export default function RichEditor({
  initialHtml = "",
  onChange,
  onUploadImage,
  onError,
  minHeight = 400,
  allowSource = false,
}: Props) {
  // null이면 에디터 화면, 문자열이면 소스 편집 중
  const [source, setSource] = useState<string | null>(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: { openOnClick: false, autolink: true },
      }),
      Image,
      VideoEmbed,
    ],
    content: initialHtml,
    immediatelyRender: false, // 서버 렌더링 시 hydration 불일치 방지
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  })

  const toggleSource = () => {
    if (!editor) return
    if (source === null) {
      setSource(formatHtml(editor.getHTML()))
    } else {
      // 소스를 에디터에 반영 → onUpdate가 정리된 HTML을 onChange로 다시 넘김
      editor.commands.setContent(source, { emitUpdate: true })
      setSource(null)
    }
  }

  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, "&:focus-within": { borderColor: "primary.main" } }}>
      <Toolbar
        editor={editor}
        onUploadImage={onUploadImage}
        onError={onError}
        source={allowSource ? { active: source !== null, toggle: toggleSource } : undefined}
      />
      <Divider />
      {source !== null && (
        <Box>
          <Box
            component="textarea"
            aria-label="HTML 소스"
            value={source}
            spellCheck={false}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
              setSource(e.target.value)
              // 소스 모드에서 바로 저장해도 반영되도록 (서버에서 sanitize)
              onChange(e.target.value)
            }}
            sx={{
              display: "block",
              width: "100%",
              minHeight: minHeight + 16,
              p: 2,
              border: 0,
              outline: "none",
              resize: "vertical",
              fontFamily: "Consolas, Menlo, monospace",
              fontSize: 13,
              lineHeight: 1.6,
              bgcolor: "grey.50",
            }}
          />
          <Box sx={{ px: 2, py: 1, fontSize: 12, color: "text.secondary", borderTop: 1, borderColor: "divider" }}>
            허용된 태그(문단, 제목 h2~h4, 굵게·기울임·밑줄·취소선, 목록, 인용, 구분선, 링크, 이미지,
            YouTube·Vimeo 임베드 iframe)만 남고 나머지는 에디터로 돌아가거나 저장할 때 제거됩니다.
            style 속성, script, 다른 사이트의 iframe은 쓸 수 없습니다.
          </Box>
        </Box>
      )}
      <Box
        sx={{
          ...contentSx,
          display: source === null ? "block" : "none",
          px: 2,
          py: 1,
          "& .tiptap": { minHeight, outline: "none" },
          "& .tiptap img.ProseMirror-selectednode": { outline: 3, outlineColor: "primary.light" },
          // 에디터 안에서는 영상을 재생하지 않고 클릭하면 블록이 선택되도록 (선택 후 Delete로 삭제)
          "& .tiptap div[data-video]": { p: 0.5, borderRadius: 1, cursor: "pointer" },
          "& .tiptap div[data-video] iframe": { pointerEvents: "none", my: 0 },
          "& .tiptap div[data-video].ProseMirror-selectednode": { outline: 3, outlineColor: "primary.light" },
        }}
      >
        <EditorContent editor={editor} />
      </Box>
    </Box>
  )
}

/** 소스에서 읽기 쉽도록 블록 태그 뒤에서 줄바꿈 (인라인 태그 사이는 건드리지 않음: 공백이 생기므로) */
function formatHtml(html: string) {
  return html.replace(/(<\/(?:p|h[1-6]|ul|ol|li|blockquote|pre)>|<hr\s*\/?>)/g, "$1\n").trim()
}

function Toolbar({
  editor,
  onUploadImage,
  onError,
  source,
}: {
  editor: Editor | null
  onUploadImage: Props["onUploadImage"]
  onError?: Props["onError"]
  /** 소스 편집 버튼 (allowSource일 때만) */
  source?: { active: boolean; toggle: () => void }
}) {
  const [uploading, setUploading] = useState(false)

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e?.isActive("heading", { level: 2 }) ?? false,
      h3: e?.isActive("heading", { level: 3 }) ?? false,
      bold: e?.isActive("bold") ?? false,
      italic: e?.isActive("italic") ?? false,
      underline: e?.isActive("underline") ?? false,
      strike: e?.isActive("strike") ?? false,
      bullet: e?.isActive("bulletList") ?? false,
      ordered: e?.isActive("orderedList") ?? false,
      quote: e?.isActive("blockquote") ?? false,
      link: e?.isActive("link") ?? false,
      canUndo: e?.can().undo() ?? false,
      canRedo: e?.can().redo() ?? false,
    }),
  })

  if (!editor || !state) return <Box sx={{ height: 44 }} />
  const chain = () => editor.chain().focus()

  const setLink = () => {
    if (state.link) {
      chain().unsetLink().run()
      return
    }
    const url = window.prompt("링크 주소 (https://...)")?.trim()
    if (!url) return
    if (!/^(https?:\/\/|mailto:|tel:)/.test(url)) {
      onError?.("링크는 http:// 또는 https://로 시작해야 합니다.")
      return
    }
    chain().extendMarkRange("link").setLink({ href: url }).run()
  }

  const insertVideo = () => {
    const input = window.prompt("YouTube 또는 Vimeo 영상 주소")?.trim()
    if (!input) return
    const src = toEmbedUrl(input)
    if (!src) {
      onError?.("YouTube 또는 Vimeo 영상 주소만 넣을 수 있습니다.")
      return
    }
    chain().setVideo(src).run()
  }

  const insertImages = async (input: HTMLInputElement) => {
    const files = Array.from(input.files ?? [])
    input.value = "" // 같은 파일을 다시 고를 수 있도록
    if (files.length === 0) return
    setUploading(true)
    try {
      for (const file of files) {
        const src = await onUploadImage(file)
        chain().setImage({ src, alt: file.name }).run()
      }
    } catch (e) {
      onError?.(e instanceof Error ? e.message : "이미지를 올리지 못했습니다.")
    } finally {
      setUploading(false)
    }
  }

  // upload: true인 버튼은 파일 선택 창을 여는 <label>로 그림 (onClick 대신 숨은 input)
  type ToolbarButton = { label: string; icon: React.ReactNode; active?: boolean; disabled?: boolean; onClick?: () => void; upload?: boolean }
  const buttons: (ToolbarButton | "|")[] = [
    { label: "제목", icon: <b style={{ fontSize: 15 }}>H2</b>, active: state.h2, onClick: () => chain().toggleHeading({ level: 2 }).run() },
    { label: "소제목", icon: <b style={{ fontSize: 14 }}>H3</b>, active: state.h3, onClick: () => chain().toggleHeading({ level: 3 }).run() },
    "|",
    { label: "굵게", icon: <FormatBoldIcon />, active: state.bold, onClick: () => chain().toggleBold().run() },
    { label: "기울임", icon: <FormatItalicIcon />, active: state.italic, onClick: () => chain().toggleItalic().run() },
    { label: "밑줄", icon: <FormatUnderlinedIcon />, active: state.underline, onClick: () => chain().toggleUnderline().run() },
    { label: "취소선", icon: <StrikethroughSIcon />, active: state.strike, onClick: () => chain().toggleStrike().run() },
    "|",
    { label: "글머리 목록", icon: <FormatListBulletedIcon />, active: state.bullet, onClick: () => chain().toggleBulletList().run() },
    { label: "번호 목록", icon: <FormatListNumberedIcon />, active: state.ordered, onClick: () => chain().toggleOrderedList().run() },
    { label: "인용", icon: <FormatQuoteIcon />, active: state.quote, onClick: () => chain().toggleBlockquote().run() },
    { label: "구분선", icon: <HorizontalRuleIcon />, onClick: () => chain().setHorizontalRule().run() },
    "|",
    { label: state.link ? "링크 해제" : "링크", icon: <LinkIcon />, active: state.link, onClick: setLink },
    { label: "이미지", icon: uploading ? <CircularProgress size={20} /> : <ImageIcon />, disabled: uploading, upload: true },
    { label: "영상 (YouTube, Vimeo)", icon: <SmartDisplayIcon />, onClick: insertVideo },
    "|",
    { label: "되돌리기", icon: <UndoIcon />, disabled: !state.canUndo, onClick: () => chain().undo().run() },
    { label: "다시 실행", icon: <RedoIcon />, disabled: !state.canRedo, onClick: () => chain().redo().run() },
  ]

  // 소스 편집 중에는 서식 버튼을 끄고 소스 버튼만 둠
  const visible = source?.active ? [] : buttons
  const sourceButton: ToolbarButton | undefined = source && {
    label: source.active ? "에디터로 돌아가기" : "HTML 소스 편집",
    icon: <CodeIcon />,
    active: source.active,
    onClick: source.toggle,
  }
  const all = sourceButton ? [...visible, ...(visible.length ? (["|"] as const) : []), sourceButton] : visible

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.25, p: 0.5, bgcolor: "grey.50" }}>
      {all.map((b, i) =>
        b === "|" ? (
          <Divider key={i} orientation="vertical" flexItem sx={{ mx: 0.5 }} />
        ) : (
          <Tooltip key={b.label} title={b.label}>
            <span>
              <IconButton
                size="small"
                aria-label={b.label}
                aria-pressed={b.active}
                disabled={b.disabled}
                onClick={b.onClick}
                component={b.upload ? "label" : "button"}
                sx={{ width: 34, height: 34, borderRadius: 1, ...(b.active && { bgcolor: "action.selected", color: "primary.main" }) }}
              >
                {b.icon}
                {b.upload && (
                  <input type="file" hidden multiple accept={ACCEPT.image} onChange={(e) => insertImages(e.currentTarget)} />
                )}
              </IconButton>
            </span>
          </Tooltip>
        )
      )}
    </Box>
  )
}
