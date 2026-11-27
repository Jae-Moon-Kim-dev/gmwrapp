// 인증 메일 링크가 돌아오는 주소: /auth/confirm
// Supabase가 보내는 두 가지 형식을 모두 처리합니다.
//   ?token_hash=...&type=signup  → verifyOtp (메일 템플릿을 바꾼 경우, 다른 기기에서 열어도 됨)
//   ?code=...                    → exchangeCodeForSession (기본 템플릿, 가입한 브라우저에서 열어야 함)
// 성공하면 로그인된 상태로 next(내부 경로만)로, 실패하면 로그인 화면에 안내를 띄웁니다.
import { NextResponse, type NextRequest } from "next/server"
import type { EmailOtpType } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const tokenHash = params.get("token_hash")
  const type = params.get("type") as EmailOtpType | null
  const code = params.get("code")
  const nextParam = params.get("next") ?? "/"
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/"

  const supabase = await createClient()
  let ok = false
  if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error
  }

  const url = request.nextUrl.clone()
  url.search = ""
  if (ok) {
    url.pathname = next
  } else {
    url.pathname = "/login"
    url.searchParams.set("error", "confirm")
  }
  return NextResponse.redirect(url)
}
