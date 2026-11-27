"use server"

// 회원가입: 입력 검사 → Supabase signUp → (이메일 인증 켜짐) 메일 안내 / (꺼짐) 완료 화면
// 가입하면 DB 트리거(private.handle_new_user)가 profiles를 guest(승인 대기)로 만들고,
// user_metadata.name을 profiles.name에 넣습니다.
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { validateSignup, type SignupInput } from "./rules"

export type SignupState = {
  error?: string
  /** 인증 메일을 보낸 주소 (이메일 인증이 켜져 있을 때) */
  sentTo?: string
}

export async function signUp(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const input: SignupInput = {
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    name: String(formData.get("name") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    passwordConfirm: String(formData.get("passwordConfirm") ?? ""),
    agreeTerms: formData.get("agreeTerms") === "on",
    agreePrivacy: formData.get("agreePrivacy") === "on",
    over14: formData.get("over14") === "on",
  }

  const problem = validateSignup(input)
  if (problem) return { error: problem }

  // 인증 메일 링크가 돌아올 주소 (Supabase Auth > URL Configuration > Redirect URLs에 등록 필요)
  const h = await headers()
  const origin = h.get("origin") ?? `https://${h.get("host")}`
  const agreedAt = new Date().toISOString()

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=/signup/done`,
      // 동의 기록. name은 트리거가 profiles.name으로 복사합니다.
      data: { name: input.name, terms_agreed_at: agreedAt, privacy_agreed_at: agreedAt, over_14_confirmed: true },
    },
  })

  if (error) return { error: signupErrorMessage(error.code, error.message) }

  // 이메일 인증이 꺼져 있으면 바로 로그인된 상태로 세션이 옵니다
  if (data.session) redirect("/signup/done")

  // 이메일 인증이 켜져 있으면 세션 없이 끝남.
  // 이미 가입된 이메일이어도 같은 응답이 오므로(가입 여부 노출 방지) 같은 안내를 보여줍니다.
  return { sentTo: input.email }
}

function signupErrorMessage(code: string | undefined, message: string) {
  switch (code) {
    case "user_already_exists":
    case "email_exists":
      return "이미 가입된 이메일입니다. 로그인하거나 비밀번호 찾기를 이용해 주세요."
    case "weak_password":
      return "비밀번호가 너무 단순합니다. 영문, 숫자를 섞어 더 길게 만들어 주세요."
    case "email_address_invalid":
      return "사용할 수 없는 이메일 주소입니다."
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "요청이 많아 잠시 후 다시 시도해 주세요."
    case "signup_disabled":
      return "현재 회원가입을 받지 않고 있습니다."
    default:
      console.error("signUp 실패:", code, message)
      return "가입 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."
  }
}
