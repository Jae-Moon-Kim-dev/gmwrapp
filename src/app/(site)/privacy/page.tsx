import type { Metadata } from "next"
import Box from "@mui/material/Box"
import LegalDocument, { type LegalSection } from "@/components/legal/LegalDocument"
import { SITE_INFO } from "@/lib/site-info"

// 개인정보 처리방침 (초안) — 교회에서 검토 후 확정하세요.
// 수집 항목·위탁 업체가 바뀌면(예: 카카오 로그인 추가, 호스팅 결정) 이 문서도 함께 고쳐야 합니다.
export const metadata: Metadata = { title: "개인정보 처리방침" }

const { name, privacyOfficer } = SITE_INFO

const Table = ({ children }: { children: React.ReactNode }) => (
  <Box sx={{ overflowX: "auto" }}>
    <table>{children}</table>
  </Box>
)

const sections: LegalSection[] = [
  {
    title: "1. 개인정보의 처리 목적",
    body: (
      <ul>
        <li>회원 가입, 본인 식별, 가입 승인 및 회원 관리</li>
        <li>게시판 이용(작성자 표시, 게시물·첨부파일 관리)</li>
        <li>문의 응대 및 홈페이지 운영에 관한 공지</li>
      </ul>
    ),
  },
  {
    title: "2. 처리하는 개인정보 항목",
    body: (
      <Table>
        <tbody>
          <tr><th>필수 (가입 시)</th><td>이메일, 비밀번호(암호화하여 저장), 이름</td></tr>
          <tr><th>자동 수집</th><td>접속 IP, 접속 일시, 로그인 유지를 위한 쿠키, 게시물·첨부파일 작성 기록</td></tr>
        </tbody>
      </Table>
    ),
  },
  {
    title: "3. 개인정보의 보유 및 이용 기간",
    body: (
      <ul>
        <li>회원 탈퇴 시까지 보유하며, 탈퇴하면 지체 없이 파기합니다.</li>
        <li>탈퇴 후에도 작성한 게시물은 남지만, 게시물과 회원 정보의 연결은 끊어지고 작성자 이름은 표시되지 않습니다.</li>
        <li>관계 법령에 따라 보존해야 하는 정보는 해당 법령이 정한 기간 동안 보관합니다.</li>
      </ul>
    ),
  },
  {
    title: "4. 개인정보의 제3자 제공",
    body: <p>교회는 정보주체의 동의가 있거나 법률에 특별한 규정이 있는 경우를 제외하고 개인정보를 제3자에게 제공하지 않습니다.</p>,
  },
  {
    title: "5. 개인정보 처리의 위탁 및 국외 이전",
    body: (
      <>
        <p>교회는 홈페이지 운영을 위해 다음과 같이 개인정보 처리 업무를 위탁하고 있습니다.</p>
        <Table>
          <thead>
            <tr><th>수탁자</th><th>위탁 업무</th><th>처리 항목</th><th>저장 위치</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Supabase, Inc. (미국)</td>
              <td>회원 인증, 데이터베이스 저장, 인증 메일 발송</td>
              <td>2항의 모든 항목</td>
              <td>대한민국(서울) 데이터센터</td>
            </tr>
            <tr>
              <td>Cloudflare, Inc. (미국)</td>
              <td>게시물 이미지·첨부파일 저장</td>
              <td>회원이 올린 파일</td>
              <td>아시아·태평양 지역 데이터센터</td>
            </tr>
            <tr>
              <td>[확인 필요] 웹 호스팅 업체</td>
              <td>홈페이지 서버 운영</td>
              <td>접속 기록</td>
              <td>[확인 필요]</td>
            </tr>
          </tbody>
        </Table>
        <p>
          위 수탁자는 해외 법인이며, 일부 정보가 국외 데이터센터에 저장되거나 수탁자의 운영·보안 관리 과정에서 국외에서
          처리될 수 있습니다. 이전은 홈페이지 이용 시 네트워크를 통해 이루어지며, 보유 기간은 3항과 같습니다.
          국외 이전을 원하지 않으면 회원 가입을 하지 않거나 탈퇴할 수 있으나, 이 경우 회원 기능을 이용할 수 없습니다.
        </p>
      </>
    ),
  },
  {
    title: "6. 개인정보의 파기 절차 및 방법",
    body: <p>보유 기간이 끝나거나 처리 목적이 달성된 개인정보는 지체 없이 파기합니다. 전자 파일은 복구할 수 없는 방법으로 삭제합니다.</p>,
  },
  {
    title: "7. 정보주체의 권리와 행사 방법",
    body: (
      <>
        <p>
          정보주체는 언제든지 자신의 개인정보 열람, 정정, 삭제, 처리정지를 요구하거나 회원 탈퇴를 요청할 수 있습니다.
          요청은 아래 개인정보 보호책임자에게 하시면 지체 없이 처리합니다.
        </p>
      </>
    ),
  },
  {
    title: "8. 만 14세 미만 아동의 개인정보",
    body: <p>홈페이지는 만 14세 미만 아동의 회원 가입을 받지 않습니다.</p>,
  },
  {
    title: "9. 개인정보의 안전성 확보 조치",
    body: (
      <ul>
        <li>비밀번호는 암호화하여 저장하며, 교회 관리자도 알 수 없습니다.</li>
        <li>모든 통신은 암호화(HTTPS)하여 전송합니다.</li>
        <li>개인정보에 접근할 수 있는 관리자를 최소한으로 지정하고 권한을 관리합니다.</li>
      </ul>
    ),
  },
  {
    title: "10. 쿠키의 사용",
    body: (
      <p>
        홈페이지는 로그인 상태를 유지하기 위해 쿠키를 사용합니다. 브라우저 설정에서 쿠키 저장을 거부할 수 있으나,
        이 경우 로그인이 필요한 기능을 이용할 수 없습니다.
      </p>
    ),
  },
  {
    title: "11. 개인정보 보호책임자",
    body: (
      <Table>
        <tbody>
          <tr><th>성명</th><td>{privacyOfficer.name}</td></tr>
          <tr><th>직책</th><td>{privacyOfficer.position}</td></tr>
          <tr><th>연락처</th><td>{privacyOfficer.contact}</td></tr>
        </tbody>
      </Table>
    ),
  },
  {
    title: "12. 권익침해 구제 방법",
    body: (
      <>
        <p>개인정보 침해에 대한 상담이나 신고는 아래 기관에 문의할 수 있습니다.</p>
        <ul>
          <li>개인정보분쟁조정위원회: 1833-6972 (www.kopico.go.kr)</li>
          <li>개인정보침해신고센터: 118 (privacy.kisa.or.kr)</li>
          <li>대검찰청: 1301 (www.spo.go.kr)</li>
          <li>경찰청: 182 (ecrm.police.go.kr)</li>
        </ul>
      </>
    ),
  },
  {
    title: "13. 처리방침의 변경",
    body: <p>이 처리방침이 변경되면 시행 7일 전부터 홈페이지에 공지합니다.</p>,
  },
]

export default function PrivacyPage() {
  return (
    <LegalDocument
      title="개인정보 처리방침"
      intro={`${name}(이하 "교회")는 개인정보 보호법에 따라 정보주체의 개인정보를 보호하고 관련 고충을 원활하게 처리하기 위해 다음과 같이 개인정보 처리방침을 공개합니다.`}
      sections={sections}
      effectiveDate={SITE_INFO.privacyEffectiveDate}
    />
  )
}
