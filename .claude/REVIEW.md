# 리뷰 / 나중에 고칠 것

발견했지만 바로 고치지 않은 문제를 모아둡니다. 고치면 항목을 지우거나 `[x]`로 바꾸세요.
형식: 증상 → 위치 → 원인(추정이면 표시) → 고치는 방법

## 버그

- [ ] **메뉴에 없는 2단 주소의 404 화면 HTML에 헤더/푸터가 없음**
  - 증상: `/nope/nope` → 404 응답이지만 서버 HTML `<body>`가 비어 있고 `NEXT_HTTP_ERROR_FALLBACK;404` 템플릿만 있음.
    `/zzz`(1단 주소)는 헤더/푸터 포함된 not-found가 정상 렌더링됨.
  - 위치: [src/app/(site)/[section]/[slug]/page.tsx](../src/app/(site)/[section]/[slug]/page.tsx) `MenuPage`의 `notFound()`
  - 원인(추정): `generateStaticParams`에 없는 파라미터를 요청 시 렌더링하다가 Suspense 밖에서 `notFound()`가 던져져
    서버 HTML 대신 클라이언트에서 not-found를 그리는 것으로 보임. dev 서버에서만 그런지, 이번 (site) 그룹 분리 전에도 그랬는지 미확인.
  - 확인: `next build && next start`로 같은 주소 확인 → 계속 그러면 `(site)/not-found.tsx` 추가나 `notFound()` 위치 조정 검토.
    Next 16 문서: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md`

- [x] **메뉴 링크는 `menus.url`, 페이지 찾기는 `slug` 사용 → 둘이 어긋나면 404**
  - 위치: [Header.tsx](../src/components/layout/Header.tsx), [MobileNav.tsx](../src/components/layout/MobileNav.tsx)의 `href={menu.url ?? "#"}`
  - 증상: 관리자 메뉴 관리의 "외부 링크" 검사(`http(s)://`만 허용) 때문에 `/sermon/sunday` 같은 내부 경로를 저장할 수 없었음.
  - 고침: [menus.ts](../src/lib/menus.ts)에 `menuHref(group, menu)` 추가 → 링크를 `/{그룹 slug}/{메뉴 slug}`로 만들고,
    `url`은 `http(s)://`로 시작하는 외부 링크일 때만 사용. 내부 경로 url은 무시됨.
  - 남은 일: [ ] DB `menus.url`에 남아 있는 내부 경로 17개(`/about/intro` 등, 모두 slug와 같은 값)를 null로 비우기.
    안 비우면 관리자 화면에서 해당 메뉴를 수정할 때 url 검사에 걸려 저장이 안 됨.

- [x] **관리자 화면에서 "Next.js encountered the unstable value Date.now() while prerendering" (Blocking Route)**
  - 위치: [admin/layout.tsx](../src/app/admin/layout.tsx) `<AdminUser />` → [auth.ts](../src/lib/auth.ts) `getCurrentUser()` → `supabase.auth.getClaims()`
  - 원인: 우리 코드에는 `Date.now()`가 없음. auth-js의 `getClaims()`가 토큰 만료 확인에 `Date.now()`를 씀.
    `partialPrefetching: true`에서는 `cookies()`로 만든 세션 데이터도 App Shell로 prerender되므로,
    `await cookies()` 뒤라도 `Date.now()`가 prerender 중에 실행되어 에러가 남.
  - 고침: `getCurrentUser`에서 `getClaims()` 앞에 `await io()` (`next/cache`) 추가 → 이후 코드는 모든 prerender에서 제외.
    `AdminUser`, `AuthButtons`는 이미 `<Suspense>` 안이라 prefetch 때는 fallback, 요청 시 사용자 정보가 채워짐.
  - 주의: 앞으로 Supabase auth 호출(`getUser`, `getSession` 등)이나 `new Date()`/`Math.random()`을 서버 컴포넌트에서 쓸 때도
    `await io()` 뒤에 두고 `<Suspense>`로 감쌀 것. 문서: `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/io.md`

## 개선

- [x] **Supabase 에러 객체를 그대로 throw → 브라우저에 `{message: ..., hint: ...}`로만 보임** (2026-11-26 posts.ts 고침)
  - 위치: [src/lib/posts.ts](../src/lib/posts.ts) 의 `if (error) throw error` (menus.ts는 `selectMenus`에서 처리함)
  - 고치기: `throw new Error(\`메뉴 조회 실패: ${error.message}\`)` 처럼 감싸기
  - 배경: API 키가 잘못됐을 때 원인("Invalid API key")이 화면에 안 보여서 찾기 어려웠음

- [ ] **`signOut`을 `@/app/(site)/login/actions`에서 import**
  - 위치: [AuthButtons.tsx](../src/components/layout/AuthButtons.tsx), [AdminUser.tsx](../src/components/admin/AdminUser.tsx)
  - 사이트/관리자 양쪽에서 쓰는 액션이 (site) 그룹 안에 있음. 인증 액션이 늘어나면 `src/app/actions/auth.ts` 같은 공용 위치로 옮기기 검토.

- [ ] **Node 20 사용 중 → Node 22 이상으로 올려야 함 (급함)**
  - 증상: R2 접근 시 `NodeVersionSupportWarning` 출력 (동작은 정상, 2026-11-26 확인 시 Node v20.19.0)
  - Supabase도 이미 요구: `@supabase/*` 2.119가 `engines: node >=22` (npm install 시 EBADENGINE 경고, build 시 deprecated 경고)
  - 위치: [src/lib/r2.ts](../src/lib/r2.ts), [scripts/check-r2.mjs](../scripts/check-r2.mjs) (`@aws-sdk/client-s3`)
  - 고치기: 로컬·배포 환경을 Node 22 LTS 이상으로 올리고 `@types/node`도 맞추기. 그 전까지는 SDK 업데이트가 막힘

- [ ] **글로 연결되지 않은 업로드 파일이 남음**
  - 증상: 글쓰기 중 이미지/첨부를 올리고 저장하지 않고 나가면 `files` 행(post_id null)과 R2 객체가 남음.
    PUT이 실패해도 `files` 행은 먼저 만들어져 있음
  - 위치: [src/lib/files.ts](../src/lib/files.ts) `createUpload`
  - 고치기: 하루 지난 `post_id is null` 행과 R2 객체를 지우는 정리 작업 (Supabase cron 또는 관리자 버튼)

- [ ] **게시판 관리자(can_admin)가 남의 글을 지울 때 그 글의 파일 행이 남음**
  - 원인: `files_delete`/`files_update` 정책이 "올린 사람 또는 사이트 관리자"만 허용. 글 작성자·메뉴 관리 권한은 포함 안 됨
  - 현재 처리: R2 객체는 서버 키로 지우고, DB 행은 못 지워 post_id null로 남음 (화면에는 안 보임).
    같은 이유로 게시판 관리자가 남의 글을 수정하며 첨부를 빼도 그대로 남음
  - 고치기: 정책에 `exists(posts p where p.id = files.post_id and (p.user_id = auth.uid() or has_menu_permission(p.menu_id,'admin')))` 추가
    (2026-11-26 마이그레이션 제안했으나 보류됨)

- [ ] **공지(`is_notice`)는 DB가 막지 않음**
  - 위치: [_utils/actions.ts](../src/app/(site)/[section]/[slug]/_utils/actions.ts) `savePostAction`에서만 관리 권한 확인.
    쓰기 권한만 있는 회원이 Supabase API로 직접 is_notice=true를 넣을 수 있음
  - 고치기: posts insert/update 정책 또는 트리거에서 `is_notice`는 has_menu_permission(menu_id,'admin')일 때만 허용

- [ ] **쓰기 권한을 잃은 작성자에게 수정 버튼이 보이지만 저장은 실패함**
  - 위치: [src/lib/permissions.ts](../src/lib/permissions.ts) `canEditPost` = 로그인 && (메뉴 admin || 작성자)
  - DB `posts_update`는 using(작성자 or admin)에 더해 with check `has_menu_permission(write) or (admin)`을 요구함.
    역할이 바뀌었거나 메뉴 권한이 줄어든 작성자는 화면에선 수정 가능해 보이지만 저장 시 RLS 에러 (2026-11-27 정책 조회로 확인)
  - 고치기: `canEditPost`를 `perm.admin || (post.user_id === me && perm.write)`로 맞추거나, 정책의 with check를 의도에 맞게 정리.
    삭제(`posts_delete`)는 write를 요구하지 않으므로 수정/삭제 버튼 조건을 나눌지도 함께 결정

- [ ] **회원 탈퇴 기능 없음**
  - 지금은 약관·처리방침에 "관리자에게 요청"으로 안내. 개인정보 보호법상 탈퇴·삭제 요청 방법이 가입보다 어려우면 안 되므로
    내 정보 화면에서 직접 탈퇴할 수 있게 만들어야 함 (auth 사용자 삭제는 secret key 또는 security definer RPC 필요)

- [ ] **Supabase 기본 메일 발송 한도**
  - Supabase 내장 SMTP는 시간당 몇 통만 보낼 수 있어 가입자가 몰리면 인증 메일이 안 감 (`over_email_send_rate_limit`).
    운영 전에 Auth > SMTP Settings에 외부 SMTP(예: Resend, 네이버 웍스, Gmail SMTP) 설정 필요

## 확인 필요 (Supabase 대시보드 설정)

- [ ] Auth > URL Configuration: Site URL과 Redirect URLs에 `http://localhost:3000/**`, `https://dev.gmwrchurch.com/**` (운영 도메인) 등록.
  안 하면 인증 메일 링크가 Site URL로만 돌아감
- [ ] Auth > Sign In / Providers > Email: "Confirm email" 켜기(권장), 비밀번호 최소 길이 8 (화면 규칙과 맞춤)
- [ ] (권장) Auth > Emails > "Confirm signup" 템플릿 링크를
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/signup/done`로 변경 →
  가입한 브라우저가 아닌 휴대폰 메일 앱에서 눌러도 인증됨. 메일 문구도 한국어로

## 확인 필요 (DB)

- [x] **회원 역할 변경 관련 RLS** (2026-11-26 확인, 변경 필요 없음)
  - 위치: [src/lib/admin/members.ts](../src/lib/admin/members.ts) `updateMemberRoles`
  - 관리자: `private.is_admin()` 정책(`*_admin`)과 `has_menu_permission`(admin이면 항상 true)으로 모든 테이블 읽기/쓰기 가능.
    다른 회원 역할 변경, 관리자 역할 부여도 `profiles_admin`으로 허용.
  - 일반 회원: `profiles_update_own`으로 자기 행은 수정 가능하지만 트리거 `trg_profiles_role_guard`(`prevent_role_escalation`)가
    관리자가 아니면 `role_id` 변경을 막음. 트랜잭션 안에서 member → admin 자기 변경을 시도해 차단되는 것 확인 후 롤백.
  - 비로그인: `private.current_role_id()`가 profiles가 없으면 guest를 돌려줌 → anon은 guest의 `menu_roles`를 따름.
- [x] **profiles 행이 없는 로그인 사용자를 member로 취급** → [auth.ts](../src/lib/auth.ts)에서 DB와 같게 `guest`로 변경
- [x] **새로 만든 메뉴에 `menu_roles`가 없어 관리자만 볼 수 있음**
  - 고침: `createMenu`가 그룹이 아닌 메뉴에 기본 권한(guest 읽기, member 쓰기)을 넣음 ([permission-rules.ts](../src/lib/admin/permission-rules.ts) `DEFAULT_LEVELS`)
  - 남은 일: [ ] 기존 메뉴 id 24 "테스트"는 행이 없음 → /admin/permissions에서 "권한없음"으로 보이니 거기서 정하기 (또는 메뉴 삭제)
- [ ] **메뉴 추가와 기본 권한 저장이 한 트랜잭션이 아님**
  - 위치: [src/lib/admin/menus.ts](../src/lib/admin/menus.ts) `createMenu` → `insertDefaultPermissions`
  - 권한 저장만 실패하면 메뉴는 남고 권한은 없음. 에러 문구로 안내하고 화면은 다시 조회함.
    완전히 묶으려면 DB 함수(RPC)나 menus INSERT 트리거로 옮겨야 함.

## 환경 / 기타

- [x] **`.next/types`에 지워진 페이지의 타입 파일이 남아 `tsc --noEmit`이 실패**
  - 이전 브랜치 파일이나, 페이지를 지운 뒤(예: admin/posts) 남은 `.next/types/validator.ts` 참조 때문
  - 고침: `npx next typegen`으로 라우트 타입을 다시 만들면 해결 (2026-11-26 확인, 지금은 tsc 전체 통과)
- [ ] **`src/app/utils/hooks/` 빈 폴더** (git 추적 안 됨, 이전 구조 잔재) → 삭제
