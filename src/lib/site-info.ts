// 교회 기본 정보. 이용약관·개인정보 처리방침·푸터에서 씁니다.
// TODO: [확인 필요] 표시된 값을 교회에서 정한 실제 정보로 바꾸세요. (나중에 site_settings 테이블로 옮겨도 됨)
export const SITE_INFO = {
  name: "광명우리교회",
  // TODO: 실제 주소, 전화번호 (푸터에 표시)
  address: "경기도 광명시",
  phone: "000-0000-0000",
  /** 개인정보 보호책임자 */
  privacyOfficer: {
    name: "[확인 필요] 성명",
    position: "[확인 필요] 직책",
    contact: "[확인 필요] 전화 또는 이메일",
  },
  /** 이용약관·처리방침 시행일 (공개하는 날로 바꾸세요) */
  termsEffectiveDate: "[확인 필요] 2026년 00월 00일",
  privacyEffectiveDate: "[확인 필요] 2026년 00월 00일",
} as const
