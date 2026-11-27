// 파일 주소: /file/123 → 권한 확인 후 R2 서명 URL로 이동 (?download=1 이면 원래 파일명으로 다운로드)
// 버킷이 비공개라 <img src>와 첨부파일 링크에 고정 주소가 필요해서 둔 예외적인 route.ts입니다.
// 권한은 files 테이블 RLS가 판단합니다 (글을 읽을 수 있으면 그 글의 파일도 볼 수 있음).
import { NextResponse, type NextRequest } from "next/server"
import { getFileUrl } from "@/lib/files"

export async function GET(request: NextRequest, ctx: RouteContext<"/file/[fileId]">) {
  const { fileId } = await ctx.params
  const id = Number(fileId)
  if (!Number.isInteger(id) || id <= 0) return new NextResponse("Not Found", { status: 404 })

  const url = await getFileUrl(id, request.nextUrl.searchParams.has("download"))
  if (!url) return new NextResponse("Not Found", { status: 404 })

  const response = NextResponse.redirect(url, 302)
  // 서명 URL은 1시간 유효 → 브라우저가 이 이동을 잠깐만 기억하도록
  response.headers.set("Cache-Control", "private, max-age=300")
  return response
}
