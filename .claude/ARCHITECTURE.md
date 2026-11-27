# gmwrapp 구조 (feature/supabase-rebuild)

광명우리교회 홈페이지. Next.js App Router + Supabase로 재구성한 버전입니다.
별도 API 서버나 `/api` 라우트 없이, **서버 컴포넌트 / Server Action / `src/lib`** 로 FE와 BE를 나눕니다.

> 이 Next.js는 버전 16입니다. 학습된 지식과 API가 다를 수 있으니 코드를 쓰기 전에
> `node_modules/next/dist/docs/`를 확인하세요 (AGENTS.md 참고).
>
> 파일(R2) 업로드/다운로드, 에디터, 권한을 구현하는 방법은 [PATTERNS.md](PATTERNS.md), 처음 개발 환경 설정은 [SETUP.md](../SETUP.md)에 있습니다.

## 기술 스택

| 영역 | 사용 |
|---|---|
| 프레임워크 | Next.js 16.4 (App Router, `cacheComponents`, `partialPrefetching`) |
| UI | React 19.3, MUI 9 (`@mui/material-nextjs` 캐시 프로바이더), Emotion |
| DB / 인증 | Supabase (`@supabase/ssr`, `@supabase/supabase-js`) |
| 폰트 | 나눔고딕 로컬 폰트 (`public/fonts`, `--font-nanum`) |
| 패키지 매니저 | npm (`package-lock.json`) |

## 폴더 구조

```
src/
├─ proxy.ts                  # (구 middleware.ts) 요청마다 세션 갱신 + /admin 로그인 체크
├─ theme.ts                  # MUI 테마 (색상, 폰트, 컴포넌트 기본값)
├─ types/database.ts         # Supabase 생성 타입 (Database, Tables<>)
│
├─ app/                      # 라우트 = 화면
│  ├─ layout.tsx             # 루트 레이아웃: html/body, 폰트, MUI 프로바이더만
│  ├─ not-found.tsx          # 404 (SiteShell로 헤더/푸터 포함)
│  ├─ (site)/                # 홈페이지 그룹 - 주소에 (site)는 안 붙음
│  │  ├─ layout.tsx          # SiteShell: Header + Footer
│  │  ├─ page.tsx            # 홈: 배너 + 최근 글(공지, 자유게시판)
│  │  ├─ [section]/[slug]/
│  │  │  ├─ page.tsx         # 메뉴 페이지 (/about/intro, /community/free ...) + 글쓰기/페이지 수정 버튼
│  │  │  ├─ write/page.tsx   # 글쓰기 (쓰기 권한)
│  │  │  ├─ edit/page.tsx    # 'page' 메뉴 본문 수정 (관리 권한)
│  │  │  ├─ [postId]/page.tsx       # 게시글 상세: HTML 본문, 첨부파일, 수정/삭제 버튼
│  │  │  ├─ [postId]/edit/page.tsx  # 글 수정 (작성자 또는 관리 권한)
│  │  │  ├─ _components/     # PostForm(글쓰기/수정), PageEditor, DeletePostButton
│  │  │  └─ _utils/          # actions(업로드 준비, 글 저장/삭제, 페이지 저장), upload(브라우저 → R2 PUT)
│  │  ├─ login/
│  │  │  ├─ page.tsx         # 로그인 화면 (+ 회원가입 링크)
│  │  │  ├─ LoginForm.tsx    # "use client" 폼 (useActionState), ?error=confirm 안내
│  │  │  └─ actions.ts       # "use server" signIn / signOut
│  │  ├─ signup/             # 회원가입: page + SignupForm + actions(signUp) + rules(입력 검사, 공용), done/(가입 완료 안내)
│  │  ├─ terms/page.tsx      # 이용약관 (초안)
│  │  └─ privacy/page.tsx    # 개인정보 처리방침 (초안)
│  ├─ auth/confirm/route.ts  # 인증 메일 링크 처리 (token_hash → verifyOtp, code → exchangeCodeForSession)
│  ├─ file/[fileId]/route.ts # 파일 주소 /file/123: RLS로 권한 확인 → R2 서명 URL로 302 (?download=1 다운로드)
│  └─ admin/                 # 관리자 (/admin/...)
│     ├─ layout.tsx          # 상단바 + 왼쪽 사이드바 (권한 검사 안 함, 아래 참고)
│     ├─ page.tsx            # 대시보드: 승인 대기(있을 때만), 회원·게시글 수, 최근 글
│     ├─ menus/              # 메뉴 관리: page(조회) + _components/MenuManager(화면) + _utils/actions(저장/삭제/순서)
│     ├─ permissions/        # 메뉴별 권한: page(조회) + _components/PermissionManager(단계 선택 표) + _utils/actions(저장)
│     └─ members/            # 회원 관리: page(조회) + _components/MemberManager(화면) + _utils/actions(역할 변경, 삭제 없음)
│
├─ components/
│  ├─ layout/                # SiteShell, Header, Footer, MobileNav, AuthButtons
│  ├─ admin/                 # AdminPage(권한 검사 틀), AdminNav, AdminMobileNav, AdminUser, navItems
│  ├─ board/                 # BoardList, BoardPagination, PageContent, PostContent(HTML 본문), Attachments, PageHeader, Loading, EmptyMessage
│  ├─ legal/LegalDocument.tsx # 약관/처리방침 공용 틀
│  ├─ editor/                # RichEditor(Tiptap + MUI 툴바, 관리자용 HTML 소스 모드), VideoEmbed(YouTube/Vimeo 블록), contentStyles(에디터/본문 공용 스타일)
│  └─ ui/NextLink.tsx        # MUI component prop에 넘기는 next/link 래퍼
│
└─ lib/                      # 서버 로직 (BE 역할, 대부분 import "server-only")
   ├─ auth.ts                # getCurrentUser (요청당 1회 cache), requireAdmin
   ├─ menus.ts               # 사이트용: getMenuTree, getMenuByPath, getNavMenus(헤더 링크), menuHref ("use cache", tag: menus)
   ├─ admin/                 # 관리자 전용 로직 (사이트 화면에서는 import하지 않음)
   │  ├─ menus.ts            # getAdminMenuTree(캐시 없음), 추가/수정/삭제/순서
   │  ├─ menu-rules.ts       # 메뉴 종류, 입력값 검사 (클라이언트/서버 공용, server-only 아님)
   │  ├─ dashboard.ts        # getDashboard (승인 대기 수, 역할별 회원 수, 게시글 수, 최근 글 + 작성자 이메일)
   │  ├─ permissions.ts      # getPermissionTable, savePermissions, insertDefaultPermissions(새 메뉴 기본 권한)
   │  ├─ permission-rules.ts # 권한 단계 0~3 ↔ can_read/write/admin, 역할별 최대 단계, 새 메뉴 기본값 (클라이언트/서버 공용)
   │  └─ members.ts          # getMembers(RPC admin_list_members, 이메일 포함), getRoles, updateMemberRoles (본인 역할 변경 불가)
   ├─ posts.ts               # getPosts, getPost, getPageContent, increaseViewCount, getAuthorNames, create/update/deletePost, savePageContent
   ├─ permissions.ts         # getMenuPermission(메뉴별 read/write/admin, 요청당 cache), canEditPost
   ├─ files.ts               # createUpload(files 행 + 업로드 URL), getFileUrl, getAttachments, attachFiles, removePostFiles
   ├─ html.ts                # sanitizePostHtml(허용 태그만, iframe은 YouTube/Vimeo 플레이어만), isEmptyHtml, toEditorHtml, fileIdsInHtml
   ├─ video-rules.ts         # 영상 주소 → 임베드 주소(toEmbedUrl), 허용 iframe 주소 검사 (클라이언트/서버 공용)
   ├─ file-rules.ts          # 업로드 형식·크기 규칙, /file/{id} 주소 (클라이언트/서버 공용)
   ├─ format-size.ts         # 파일 크기 표시 (공용)
   ├─ r2.ts                  # Cloudflare R2: createUploadUrl / createDownloadUrl(서명 URL), putObject, deleteObject, makeStorageKey
   ├─ format.ts              # formatDate (Asia/Seoul)
   ├─ site-info.ts           # 교회 이름·주소·전화, 개인정보 보호책임자, 약관 시행일 (푸터·약관에서 사용)
   └─ supabase/
      ├─ env.ts              # URL / PUBLISHABLE_KEY 읽기 (없으면 즉시 에러)
      ├─ server.ts           # 쿠키 기반 서버 클라이언트 (로그인 사용자 기준 RLS)
      ├─ public.ts           # 쿠키 없는 클라이언트 (캐시 가능한 공용 데이터용)
      ├─ client.ts           # 브라우저 클라이언트
      └─ proxy.ts            # updateSession: 토큰 갱신, /admin 비로그인 → /login
```

## FE / BE 경계

별도 API 계층(`route.ts` + axios 서비스)을 두지 않습니다. 경계는 파일 단위입니다.

| 역할 | 위치 | 규칙 |
|---|---|---|
| 화면 (서버) | `app/**/page.tsx`, `components/**` (기본) | 데이터는 `src/lib` 함수로만 가져옴. Supabase 직접 호출 X |
| 화면 (클라이언트) | `"use client"` 파일 (LoginForm, MobileNav 등) | 입력, 상태, 인터랙션만 |
| 쓰기 진입점 | `app/**/actions.ts` (`"use server"`) | 폼 파싱, 검증, `redirect`만. 로직이 커지면 `src/lib`으로 |
| 데이터 접근 (DAL) | `src/lib/*.ts` (`import "server-only"`) | Supabase 쿼리, 권한 확인. 실제 BE 로직은 여기 |

`route.ts`(Route Handler)는 외부 클라이언트(모바일 앱, 웹훅 등)가 필요할 때만 추가하고,
그때도 `src/lib` 함수를 호출하는 얇은 진입점으로 만듭니다.
예외: `app/auth/confirm/route.ts` — Supabase 인증 메일 링크가 돌아오는 주소.
예외: `app/file/[fileId]/route.ts` — 비공개 버킷 파일을 `<img src>`·다운로드 링크에서 고정 주소로 쓰기 위한 리다이렉트.

## 라우팅

- 메뉴 주소는 DB `menus`의 slug로 결정됩니다: `/{그룹 slug}/{메뉴 slug}`
- `[section]/[slug]/page.tsx` 하나가 모든 메뉴를 처리하고 `menu_type`에 따라 본문을 바꿉니다.
  - `page` → `PageContent` (해당 메뉴의 최신 글 1개를 본문으로)
  - `board` → `BoardList` (`?page=` 페이지네이션, 15개씩)
  - `gallery`, `sermon` → 지금은 목록으로 표시 (TODO: 전용 화면)
- 글쓰기·수정 주소: `/{그룹}/{메뉴}/write`, `/{그룹}/{메뉴}/{글 id}/edit`, 페이지 본문 수정 `/{그룹}/{메뉴}/edit`
  - 권한 없으면 비로그인 → `/login?next=...`, 로그인했지만 권한 없음 → 목록/상세로 이동
  - 버튼 표시는 `getMenuPermission`, 실제 차단은 RLS. 공지(`is_notice`)는 관리 권한일 때만 Server Action에서 반영

### 게시글 작성 흐름

1. 에디터 이미지 / 첨부파일 선택 → `prepareUploadAction`(권한·형식 검사, `files` 행 생성, post_id 없음) → 브라우저가 R2에 PUT
2. 본문 이미지는 `/file/{id}` 주소로 HTML에 들어감
3. 저장 → `savePostAction`: 제목/본문 검사, `sanitizePostHtml`, 글 저장, 본문 이미지 + 첨부파일을 `attachFiles`로 글에 연결
   (수정 시 지운 첨부파일, 본문에서 빠진 이미지는 DB 행과 R2 객체 삭제)
4. 글 삭제 → 파일 행·R2 객체 삭제 후 글 삭제
- 본문 HTML은 저장할 때와 그릴 때(`PostContent`) 모두 sanitize. 태그 없는 예전 글은 일반 텍스트로 표시
- `generateStaticParams`로 메뉴 주소를 미리 만들고, 권한에 따라 달라지는 본문은 `Suspense` 안에서 요청 시 렌더링합니다.

## 데이터 / 캐시

- **메뉴**: 모든 방문자에게 같으므로 `public.ts` 클라이언트 + `"use cache"`, `cacheTag("menus")`, `cacheLife("hours")`.
  관리자에서 메뉴를 바꾸면 Server Action에서 `updateTag("menus")`로 즉시 만료 (`admin/menus/_utils/actions.ts`).
- **게시글**: 읽기 권한을 RLS가 판단하므로 `server.ts`(쿠키) 클라이언트로 읽고 캐시하지 않습니다.
  쿠키 클라이언트는 토큰 만료 확인에 `Date.now()`를 쓰므로 `createClient()`가 `await io()`로 prerender에서 빠집니다.
  그래서 쿠키 클라이언트를 쓰는 컴포넌트는 반드시 `Suspense` 안에 둡니다.
- **현재 사용자**: `getCurrentUser`는 React `cache`로 요청당 한 번만 조회.
- **첨부파일 (R2)**: 버킷 `gmwrchurch`(APAC)는 비공개(r2.dev 꺼짐). 게시글 읽기 권한이 메뉴마다 다르므로 공개 URL을 쓰지 않고,
  서버에서 `files` 행을 RLS로 읽은 뒤 `createDownloadUrl`로 서명 URL을 만들어 줍니다.
  업로드는 Server Action에서 권한 확인 → `makeStorageKey` + `createUploadUrl` → 브라우저가 PUT → `files` insert.
  버킷 CORS: `localhost:3000`, `dev.gmwrchurch.com`, `gmwrchurch.com`, `www.gmwrchurch.com` / GET·PUT·HEAD / `Content-Type` 헤더.
  운영 도메인이 바뀌면 CORS도 같이 바꿔야 합니다.

## 인증 / 권한

1. `login/actions.ts`의 `signIn` → `supabase.auth.signInWithPassword` → 쿠키 저장 → `next` 경로로 redirect (내부 경로만 허용)
2. `src/proxy.ts` → `updateSession`이 매 요청 `getClaims()`로 토큰 갱신
3. `/admin`: proxy에서 비로그인 차단 → 페이지에서 `requireAdmin()`으로 관리자 여부 재확인
   - 관리자 페이지는 `<AdminPage title="...">`로 감쌉니다. children은 `requireAdmin()` 통과 후에만 그려집니다.
     page 함수 본문(AdminPage 밖)에서 데이터를 조회하면 검사를 우회하니 조회는 children 컴포넌트 안에서 합니다.
   - `admin/layout.tsx`에서는 권한 검사를 하지 않습니다 (레이아웃은 페이지 이동 시 다시 실행되지 않음).
   - 관리자 Server Action은 첫 줄에서 반드시 `await requireAdmin()`.
   - 새 관리자 화면: `app/admin/<이름>/page.tsx` 추가 + `components/admin/navItems.ts`에 한 줄 추가
4. 역할: `profiles.role_id → roles.code` (`admin` 관리자 / `member` 교인 / `guest` 방문자)
   - 승인제: 가입하면 트리거(`private.handle_new_user`)가 guest로 만듦 = 승인 대기 (비로그인과 같은 권한)
   - 회원가입(`/signup`): 이메일·비밀번호·이름 + 만 14세 이상, 이용약관, 개인정보 수집·이용 동의(필수 3개).
     이름은 `user_metadata.name` → 트리거가 `profiles.name`으로 복사. 동의 시각은 `user_metadata.terms_agreed_at` 등에 기록
   - 이메일 인증이 켜져 있으면 메일 링크 → `/auth/confirm` → `/signup/done`. 꺼져 있으면 가입 직후 `/signup/done`
   - `profiles` 본인 수정은 허용되지만 `role_id` 변경은 트리거(`prevent_role_escalation`)가 관리자만 허용
   - 관리자가 회원 관리에서 member로 바꾸면 승인. 대시보드에 승인 대기 수 표시 → `/admin/members?role=guest`
5. 메뉴별 읽기/쓰기/관리 권한: `menu_roles` (RLS에서 사용). 관리자 화면에서는 단계(0 권한없음 / 1 읽기 / 2 쓰기 / 3 관리)로 다룸
   - admin은 항상 모든 권한(설정 대상 아님), guest(비로그인 포함)는 읽기까지만
   - 새 메뉴(그룹 제외)는 guest 읽기, member 쓰기가 자동으로 들어감 (`DEFAULT_LEVELS`)

## DB 테이블 (Supabase public)

| 테이블 | 용도 | 주요 컬럼 |
|---|---|---|
| `menus` | 메뉴 트리 | `parent_id`, `slug`, `menu_type`, `sort_order`, `is_visible` |
| `roles` | 역할 | `code`, `name`, `is_editable` |
| `menu_roles` | 메뉴별 권한 | `menu_id`, `role_id`, `can_read`, `can_write`, `can_admin` |
| `profiles` | 회원 (auth.users 1:1) | `id`, `name`, `role_id` |
| `posts` | 게시글 / 페이지 본문 | `menu_id`, `title`, `content`, `is_notice`, `view_count`, `user_id` |
| `post_meta` | 게시글 부가정보 | `post_id`, `meta_key`, `meta_value` |
| `comments` | 댓글 | `post_id`, `parent_id`, `user_id`, `content` |
| `files` | 첨부파일 | `post_id`, `storage_key`, `original_name`, `mime_type`, `size` |
| `site_settings` | 사이트 설정 | `setting_key`, `setting_value` |

RPC: `increment_post_view(p_post_id)`, `admin_list_members()` (관리자 전용, profiles + auth.users.email. profiles는 공개라 email을 복사하지 않음)

## 환경 변수 (`.env.local`)

```
NEXT_PUBLIC_SUPABASE_URL=https://<project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

```
# 서버 전용 (NEXT_PUBLIC_ 금지)
R2_ACCOUNT_ID=3465ea10a797191dcbe05c9bac1a4cd2
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=gmwrchurch
```

- R2 키: 대시보드 > R2 > API 토큰 관리 > Object Read & Write, 버킷 `gmwrchurch`만 지정. 연결 확인 `node --env-file=.env.local scripts/check-r2.mjs`
- Publishable key만 사용합니다. `sb_secret_...` 키는 `NEXT_PUBLIC_`에 절대 넣지 않습니다.
- `.env` 변경 후에는 dev 서버를 재시작해야 반영됩니다.

## 남은 작업 (코드 내 TODO)

- 약관·처리방침 확정: `src/lib/site-info.ts`의 [확인 필요] 값, 처리방침의 웹 호스팅 업체
- 회원 탈퇴 / 내 정보(이름 수정) 화면
- 비밀번호 찾기(재설정 메일)
- 게시판 후속 작업 (작성/수정/삭제, 에디터, 첨부파일은 완료)
  - 게시글 관리 화면은 두지 않음: 수정/삭제는 게시판에서 직접 (관리자·can_admin은 남의 글도 가능)
  - 글 수정 화면에 관리자용 "게시판 이동" 선택 추가 (글이 있는 메뉴는 삭제가 막히므로 옮길 방법 필요)
  - 댓글, 추천, 검색, "운영자 이름으로 쓰기"(이전 홈페이지 admin_yn) — 아직 없음
- gallery / sermon 전용 화면
- 홈 배너 이미지, 교회 소개 문구
