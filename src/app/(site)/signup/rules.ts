// 회원가입 입력 규칙. 가입 화면(클라이언트)과 Server Action이 같이 씁니다.

export type SignupInput = {
  email: string
  name: string
  password: string
  passwordConfirm: string
  agreeTerms: boolean
  agreePrivacy: boolean
  over14: boolean
}

export const PASSWORD_MIN = 8
export const NAME_MAX = 20
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** 문제가 있으면 첫 번째 메시지, 없으면 null */
export function validateSignup(v: SignupInput): string | null {
  if (!EMAIL.test(v.email) || v.email.length > 254) return "이메일 주소를 확인해 주세요."
  if (v.name.length < 2 || v.name.length > NAME_MAX) return `이름은 2~${NAME_MAX}자로 입력해 주세요.`
  if (v.password.length < PASSWORD_MIN) return `비밀번호는 ${PASSWORD_MIN}자 이상으로 입력해 주세요.`
  if (v.password.length > 72) return "비밀번호는 72자 이하로 입력해 주세요."
  if (v.password !== v.passwordConfirm) return "비밀번호가 서로 다릅니다."
  if (!v.over14) return "만 14세 이상만 가입할 수 있습니다."
  if (!v.agreeTerms) return "이용약관에 동의해 주세요."
  if (!v.agreePrivacy) return "개인정보 수집·이용에 동의해 주세요."
  return null
}
