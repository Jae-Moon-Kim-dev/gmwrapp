# 파일(R2) · 에디터 · 권한 패턴

게시판, 갤러리, 설교 같은 기능을 만들 때 그대로 따라 쓰는 패턴입니다.
전체 구조는 [ARCHITECTURE.md](ARCHITECTURE.md), 알려진 문제는 [REVIEW.md](REVIEW.md)를 보세요.

```
화면(클라이언트)            Server Action                 src/lib (server-only)            외부
PostForm / RichEditor  →  _utils/actions.ts         →  files.ts / posts.ts / permissions.ts →  Supabase (RLS)
        │                  (입력 검사·권한 확인)         r2.ts (서명 URL)                    →  Cloudflare R2
        └── upload.ts: 서명 URL로 R2에 직접 PUT ─────────────────────────────────────────────→  R2
<img src="/file/12">  →  app/file/[fileId]/route.ts  →  files.ts getFileUrl (RLS)           →  302 → R2 서명 URL
```

---

## 1. Cloudflare R2 연결

### 1-1. 버킷과 키

| 항목 | 값 |
|---|---|
| 버킷 | `gmwrchurch` (위치 APAC) |
| 공개 접근 | **꺼짐** (r2.dev 주소 없음, 커스텀 도메인 없음) |
| 엔드포인트 | `https://{R2_ACCOUNT_ID}.r2.cloudflarestorage.com` (S3 호환 API) |
| API 토큰 | *R2 > API 토큰 관리* → **Object Read & Write**, 버킷 `gmwrchurch`만 지정 |
| 환경 변수 | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` (서버 전용, `NEXT_PUBLIC_` 금지) |
| 연결 확인 | `node --env-file=.env.local scripts/check-r2.mjs` (올리기 → 서명 URL로 읽기 → 지우기) |

버킷을 공개하지 않는 이유: 메뉴마다 읽기 권한이 다르기 때문입니다(교인 전용 게시판 등). 공개 URL을 쓰면 주소만 알면
누구나 볼 수 있습니다. 그래서 **항상 서버가 권한을 확인한 뒤 짧게 유효한 서명 URL을 줍니다.**

### 1-2. 버킷 CORS

브라우저가 R2에 직접 PUT하므로 CORS가 필요합니다. *R2 > gmwrchurch > 설정 > CORS 정책*:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000", "https://dev.gmwrchurch.com", "https://gmwrchurch.com", "https://www.gmwrchurch.com"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type"]
  }
]
```

- **도메인이나 포트가 바뀌면 여기도 같이 바꿔야 합니다.** 안 바꾸면 업로드할 때 브라우저 콘솔에 CORS 오류가 납니다.
- 다운로드(`<img>`, 링크)는 302로 이동하는 일반 요청이라 CORS와 관계없습니다.

### 1-3. 클라이언트 설정 ([src/lib/r2.ts](../src/lib/r2.ts))

```ts
new S3Client({
  region: "auto",
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId, secretAccessKey },
  requestChecksumCalculation: "WHEN_REQUIRED",   // ← 꼭 필요
  responseChecksumValidation: "WHEN_REQUIRED",
})
```

- AWS SDK v3 기본값은 모든 요청에 CRC32 체크섬을 넣습니다. 그러면 서명 URL에 브라우저가 보내지 않는 헤더가 들어가서
  PUT이 `403 SignatureDoesNotMatch`로 실패합니다. 두 옵션을 지우지 마세요.
- 환경 변수는 처음 R2를 쓸 때 검사합니다(lazy). 키가 없어도 파일을 안 쓰는 화면은 동작합니다.
- `import "server-only"` — 클라이언트 컴포넌트에서 import하면 빌드 에러가 납니다. 이게 정상입니다.

| 함수 | 용도 |
|---|---|
| `makeStorageKey(folder, name)` | `{folder}/{yyyy}/{mm}/{uuid}.{ext}`. 원래 파일명은 키에 넣지 않고 `files.original_name`에 저장 |
| `createUploadUrl(key, contentType, 600)` | PUT 서명 URL (10분) |
| `createDownloadUrl(key, { downloadName })` | GET 서명 URL (1시간). `downloadName`을 주면 `Content-Disposition: attachment` |
| `putObject` / `deleteObject` | 서버에서 직접 올리기 / 지우기 |

---

## 2. 파일 데이터 (`files` 테이블)

| 컬럼 | 설명 |
|---|---|
| `id` | `/file/{id}` 주소에 쓰는 번호 |
| `storage_key` | R2 객체 키 |
| `category` | `image`(본문 이미지) / `attachment`(첨부파일) |
| `original_name`, `mime_type`, `size` | 원래 파일명, Content-Type, 바이트 |
| `uploaded_by` | 올린 사람 (`auth.uid()`와 같아야 insert 가능) |
| `post_id` | 연결된 글. **업로드 직후에는 null**, 글을 저장할 때 연결 |

R2 폴더: 본문 이미지는 `images/`, 첨부파일은 `attachments/`.

규칙은 [src/lib/file-rules.ts](../src/lib/file-rules.ts) 한 곳에 있고 클라이언트·서버가 같이 씁니다.

- 이미지: jpg, jpeg, png, gif, webp
- 첨부: 이미지 + zip, nwc, pdf, hwp, hwpx, ppt(x), doc(x), xls(x), mp3
- 파일당 10MB, 첨부는 글당 10개
- `contentTypeOf`: hwp처럼 브라우저가 형식을 모르면 `type`이 빈 문자열입니다. 이때 `application/octet-stream`을 씁니다.
  **서명할 때의 Content-Type과 PUT 헤더가 같아야 하므로** 양쪽 모두 이 함수가 돌려준 값을 씁니다.

---

## 3. 업로드 패턴

```mermaid
sequenceDiagram
  participant B as 브라우저 (upload.ts)
  participant A as prepareUploadAction
  participant DB as Supabase files
  participant R2
  B->>B: checkFile (형식·크기, 빠른 안내용)
  B->>A: { menuId, kind, name, type, size }
  A->>A: 메뉴 확인, 권한 확인 (page 메뉴 → admin, 그 외 → write), checkFile 다시
  A->>DB: insert files (post_id null, uploaded_by = 나)
  A->>A: createUploadUrl(key, contentType)
  A-->>B: { fileId, uploadUrl, contentType }
  B->>R2: PUT uploadUrl (Content-Type 헤더)
  B->>B: 이미지 → 본문에 /file/{id} 삽입, 첨부 → 목록에 id 추가
```

왜 이렇게 하나요?

- Server Action 요청 본문은 기본 1MB까지라 파일을 Server Action으로 보낼 수 없습니다. 서버를 거치지 않으니 서버 부담도 없습니다.
- 서명 URL에는 키와 Content-Type이 고정되어 있어서, 브라우저는 서버가 정한 위치에 정해진 형식으로만 올릴 수 있습니다.

클라이언트에서 쓰는 방법 ([_utils/upload.ts](../src/app/(site)/[section]/[slug]/_utils/upload.ts)):

```ts
import { uploadFile, uploadImage } from "../_utils/upload"

const id = await uploadFile(menuId, "attachment", file)  // 첨부: files.id
const src = await uploadImage(menuId, file)               // 이미지: "/file/123" (에디터에 넣을 주소)
// 실패하면 사용자에게 보여줄 메시지로 throw → catch해서 setError(e.message)
```

### 3-1. 글에 연결하고 정리하기 (`savePostAction`)

파일은 업로드할 때는 주인 없는 상태이고, **글을 저장할 때 연결됩니다.**

| 상황 | 처리 |
|---|---|
| 새 글 | `attachFiles(postId, [...본문 이미지 id, ...새 첨부 id], userId)` |
| 수정: 첨부를 지움 | `removePostFiles(postId, { ids: removedAttachmentIds })` |
| 수정: 본문에서 이미지를 뺌 | `removePostFiles(postId, { keepImageIds: fileIdsInHtml(content) })` → 본문에 없는 image 행 삭제 |
| 글 삭제 | `getPostFileKeys` → `removePostFiles` → `deletePost` → 남은 키도 `deleteObjects` |
| page 메뉴 저장 | `savePageAction`: 본문에서 빠진 이미지 정리 → 새 이미지 연결 |

- 본문 이미지 id는 클라이언트가 보낸 목록을 믿지 않고, **sanitize한 HTML에서 `/file/(\d+)` 패턴으로 다시 뽑습니다** (`fileIdsInHtml`).
- `attachFiles`는 `post_id is null` **이면서** `uploaded_by = 나`인 행만 연결합니다. 남의 파일 id를 넣어도 연결되지 않습니다.
- 삭제 순서는 **DB 행을 먼저, R2 객체는 나중**입니다. R2 삭제가 실패해도 객체만 남고 화면에는 영향이 없습니다(`Promise.allSettled`, 로그만 남김).
- 글을 지우면 `files.post_id`가 null이 되므로, 키 목록을 **먼저** 받아 둡니다.

---

## 4. 다운로드 / 표시 패턴

모든 파일은 고정 주소 **`/file/{id}`** 로 씁니다 ([app/file/[fileId]/route.ts](../src/app/file/[fileId]/route.ts)).

```
GET /file/12            → 302 → R2 서명 URL (이미지는 브라우저에서 바로 표시)
GET /file/12?download=1 → 302 → R2 서명 URL (원래 파일명으로 다운로드)
```

1. `getFileUrl(id)`이 쿠키 클라이언트로 `files`를 조회합니다. 그래서 **RLS가 권한을 판단합니다**.
   - 글에 연결된 파일: 그 글을 읽을 수 있으면 볼 수 있음 (`posts_select` → `has_menu_permission(menu_id, 'read')`)
   - 아직 연결 안 된 파일: 올린 사람만 (글쓰기 중 미리보기용)
   - 사이트 관리자: 전부
2. 권한이 없거나 없는 파일이면 404를 줍니다(존재 여부를 알려 주지 않음).
3. `category`가 `attachment`면 `?download`가 없어도 **항상 다운로드**로 줍니다. html/svg 파일이 브라우저에서 열려 스크립트가 실행되는 것을 막기 위해서입니다.
4. 응답에 `Cache-Control: private, max-age=300`을 붙여 같은 이미지를 5분 동안 다시 묻지 않게 합니다. 서명 URL은 1시간 유효합니다.

화면에서 쓰는 법:

```tsx
<img src={fileUrl(id)} />                          // 본문 이미지 (에디터가 자동으로 넣음)
<a href={`${fileUrl(id)}?download=1`}>파일명</a>    // 첨부파일 (components/board/Attachments.tsx)
```

- 다른 도메인(R2)으로 이동하므로 `next/link`가 아니라 **일반 `<a>`** 를 씁니다.
- `next/image`는 쓰지 않습니다(외부 서명 URL + 권한 문제).

---

## 5. 새 기능에서 파일을 쓸 때 (예: 갤러리)

1. 형식·크기 규칙이 다르면 `file-rules.ts`에 `FileKind`와 확장자 목록을 추가합니다. 클라이언트·서버가 같이 씁니다.
2. Server Action에서 **권한 확인 → `checkFile` → `createUpload`** 를 합니다. `prepareUploadAction`을 그대로 쓰거나 같은 순서로 만듭니다.
3. 브라우저는 `uploadFile`로 올리고 id만 들고 있다가, 저장 Server Action에서 `attachFiles`로 연결합니다.
4. 표시는 `/file/{id}`로 합니다. R2 키나 서명 URL을 DB·HTML에 저장하지 마세요(서명 URL은 1시간 뒤 만료됩니다).
5. 지울 때는 `removePostFiles`/`deleteObjects`를 씁니다. DB 행을 먼저 지우고 R2를 나중에 지웁니다.
6. 새 도메인에서 업로드한다면 R2 CORS에 그 도메인을 추가합니다.

---

## 6. 에디터 패턴 (Tiptap)

### 6-1. 구성

| 파일 | 역할 |
|---|---|
| [components/editor/RichEditor.tsx](../src/components/editor/RichEditor.tsx) | `"use client"`. Tiptap(StarterKit + Image + VideoEmbed) + MUI 툴바, HTML 소스 모드 |
| [components/editor/VideoEmbed.ts](../src/components/editor/VideoEmbed.ts) | YouTube/Vimeo 블록 노드. `<div data-video><iframe ...></iframe></div>` |
| [components/editor/contentStyles.ts](../src/components/editor/contentStyles.ts) | 본문 스타일 `contentSx`. **에디터와 보기 화면이 같이 씀** (보이는 그대로 저장됨) |
| [lib/html.ts](../src/lib/html.ts) | `sanitizePostHtml`(허용 목록), `isEmptyHtml`, `isPlainText`, `toEditorHtml`, `fileIdsInHtml` |
| [lib/video-rules.ts](../src/lib/video-rules.ts) | `toEmbedUrl`(붙여넣은 주소 → 임베드 주소), `isAllowedEmbedSrc` (클라이언트·서버 공용) |
| [components/board/PostContent.tsx](../src/components/board/PostContent.tsx) | 본문 표시. 그릴 때 한 번 더 sanitize |

### 6-2. 사용법

```tsx
"use client"
const html = useRef(initialHtml)          // 입력할 때마다 리렌더하지 않도록 ref에 보관
<RichEditor
  initialHtml={initialHtml}               // 수정이면 toEditorHtml(post.content) (서버에서 변환)
  onChange={(v) => (html.current = v)}
  onUploadImage={(file) => uploadImage(menuId, file)}  // "/file/123"을 돌려주는 함수
  onError={setError}
  allowSource={perm.admin}                // HTML 소스 모드: 메뉴 관리 권한일 때만
/>
// 저장: startTransition(() => savePostAction({ ..., content: html.current }))
```

- `immediatelyRender: false`: SSR hydration 불일치를 막습니다. 에디터는 클라이언트에서만 그려집니다.
- 이미지 버튼은 숨은 `<input type="file" multiple accept={ACCEPT.image}>`입니다. 파일마다 `onUploadImage` → `setImage({ src })`를 합니다.
- 영상 버튼: 주소 입력 → `toEmbedUrl` → `setVideo(src)`. YouTube는 `youtube-nocookie.com/embed/{id}`로 바꿉니다(재생 전 추적 쿠키 없음).
  watch/youtu.be/shorts/live/embed 주소와 Vimeo 일반·비공개(`/{id}/{hash}`) 주소를 지원합니다.
- 링크는 `http(s)://`, `mailto:`, `tel:`만 허용합니다. 저장하면 모든 링크에 `target="_blank" rel="noopener noreferrer"`가 붙습니다.

### 6-3. HTML 안전 처리 (XSS)

**본문 HTML은 저장할 때와 그릴 때 모두 `sanitizePostHtml`을 거칩니다.** 에디터의 검사는 사용자 편의용이고, 보안은 서버가 맡습니다.

- 허용 태그: `p br h2 h3 h4 strong b em i u s blockquote ul ol li hr code pre a img iframe`
- 허용 속성: `a[href target rel]`, `img[src alt title]`, `ol[start]`, `iframe[src ...]`. **`style`, `class`, `on*`는 모두 제거됩니다.**
- `img`: `/file/123` 같은 상대 주소나 `https`만 허용합니다.
- `iframe`: 호스트(`www.youtube.com`, `www.youtube-nocookie.com`, `player.vimeo.com`)와 경로 정규식(`isAllowedEmbedSrc`)을 둘 다 통과해야 남습니다.
  붙여넣은 임베드 코드의 width/style 등은 버리고 정해진 속성(`allow`, `loading="lazy"` 등)만 다시 붙입니다.
- 소스 모드(관리자)에서 어떤 HTML을 넣어도 위 규칙으로 정리됩니다.

### 6-4. 예전 글 (일반 텍스트)

이전 홈페이지 글은 태그 없는 텍스트입니다.

- 보기: `isPlainText` → `white-space: pre-wrap`으로 그대로 표시합니다(HTML로 해석하지 않음).
- 수정: `toEditorHtml`이 줄마다 escape한 `<p>`로 바꿔 에디터에 넣습니다. 저장하면 HTML 글이 됩니다.

### 6-5. 서식을 하나 추가하려면 (예: 표, 글자 색)

**네 곳을 같이 바꿔야 합니다.** 하나라도 빠지면 저장할 때 사라지거나 보기 화면이 달라집니다.

1. `RichEditor.tsx`: Tiptap extension 추가 + 툴바 버튼
2. `lib/html.ts`: `allowedTags` / `allowedAttributes`에 추가 (style이 필요하면 `allowedStyles`로 속성 값까지 제한)
3. `contentStyles.ts`: 보기 스타일
4. 에디터 안내 문구(소스 모드 하단 설명)

---

## 7. 권한 패턴

### 7-1. 역할과 메뉴 권한

| 역할 (`roles.code`) | 의미 | 메뉴 권한 |
|---|---|---|
| `admin` | 관리자 | **항상 모든 권한** (`is_admin()`). `menu_roles` 설정 대상 아님 |
| `member` | 교인 (승인됨) | `menu_roles`대로 |
| `guest` | 승인 대기 + **비로그인** | `menu_roles`대로, 최대 읽기 |

- 가입하면 트리거 `private.handle_new_user`가 `profiles`를 guest로 만듭니다. 관리자가 *회원 관리*에서 member로 바꾸면 승인입니다.
- `profiles` 본인 수정은 가능하지만 `role_id` 변경은 트리거 `prevent_role_escalation`이 막습니다(관리자 또는 SQL Editor만 가능).
- `menu_roles(menu_id, role_id, can_read, can_write, can_admin)`는 관리자 화면에서 **단계**로 다룹니다
  ([permission-rules.ts](../src/lib/admin/permission-rules.ts)): `0 권한없음 / 1 읽기 / 2 쓰기 / 3 관리`.
  "읽기 없이 쓰기" 같은 조합은 만들 수 없습니다. 새 메뉴는 `DEFAULT_LEVELS`(guest 1, member 2)로 만들어집니다.

| 권한 | 할 수 있는 일 |
|---|---|
| read | 목록·글·파일 보기 |
| write | 글쓰기, 파일 올리기, **내 글** 수정·삭제 |
| admin (메뉴 관리) | 남의 글 수정·삭제, 공지 등록, HTML 소스 모드, page 메뉴 본문 수정 |

### 7-2. DB가 최종 판단 (RLS)

핵심 함수 (모두 `security definer`, `private` 스키마):

```sql
private.is_admin()                       -- 내 profiles.role_id가 admin인가
private.current_role_id()                -- 내 역할, profiles가 없거나 비로그인이면 guest
private.has_menu_permission(menu_id, 'read' | 'write' | 'admin')
  = is_admin() OR menu_roles(menu_id, current_role_id()).can_xxx
```

| 테이블 | select | insert | update | delete |
|---|---|---|---|---|
| `posts` | `has_menu_permission(read)` | 본인 + `write` | (본인 or `admin`) → 결과도 `write` or `admin` | 본인 or `admin` |
| `files` | 연결된 글이 보이면 / 올린 사람 / 사이트 관리자 | `uploaded_by = 나` | 올린 사람 / 사이트 관리자 | 올린 사람 / 사이트 관리자 |
| `comments` | 글이 보이면 | 본인 + 글이 보이면 | 본인 | 본인 or `admin` |
| `menus` | `is_visible` or 관리자 | 관리자 | 관리자 | 관리자 |
| `menu_roles`, `roles`, `profiles`, `site_settings` | 모두 | 관리자 | 관리자 (`profiles`는 본인도) | 관리자 |

- insert/update/delete 정책은 대부분 `authenticated` 전용입니다. 비로그인은 쓰기가 불가능합니다.
- RPC: `increment_post_view`(읽기 권한이 있을 때만 +1), `admin_list_members`(관리자만, auth.users 이메일 포함).

### 7-3. 앱은 같은 규칙을 "미리" 적용

권한 확인은 여러 층에서 합니다. **화면·액션 검사는 UX와 명확한 에러 메시지를 위한 것이고, 실제로 막는 것은 RLS입니다.**

| 층 | 어디서 | 하는 일 |
|---|---|---|
| 1. proxy | [src/proxy.ts](../src/proxy.ts) → `updateSession` | 매 요청 토큰 갱신. `/admin` 비로그인 → `/login?next=` |
| 2. 페이지 | `write/page.tsx`, `[postId]/edit/page.tsx` 등 | 비로그인 → `/login?next=...`, 권한 없음 → 목록/상세로 `redirect` |
| 3. 버튼 표시 | `getMenuPermission(menuId)` → `perm.write`, `perm.admin`, `canEditPost` | 글쓰기·수정·삭제·공지 UI 표시 |
| 4. Server Action | `_utils/actions.ts` | 클라이언트가 보낸 값은 믿지 않고 **다시** 확인. 공지 여부는 `perm.admin`일 때만 반영 |
| 5. RLS | Supabase | 최종 차단 |

[src/lib/permissions.ts](../src/lib/permissions.ts):

```ts
const perm = await getMenuPermission(menuId)   // { read, write, admin, user } — 요청당 메뉴별 1회 (React cache)
perm.user          // null이면 비로그인
perm.write         // 로그인 + can_write (admin 역할은 항상 true)
canEditPost(perm, post)  // 로그인 && (perm.admin || 작성자 본인)
```

- 이 함수의 규칙은 `has_menu_permission`과 **같아야** 합니다. DB 정책을 바꾸면 여기도 같이 바꾸세요.
- 쓰기/관리는 `!!user &&`를 붙입니다. DB 정책이 authenticated 전용이므로, guest 행에 실수로 write가 켜져 있어도 비로그인에게 버튼이 보이지 않습니다.

### 7-4. Server Action 쓰는 순서 (게시판형)

```ts
"use server"
export async function someAction(input: Input): Promise<ActionResult> {
  // 1) 형식 검사 (id는 양의 정수, 문자열 길이 등) — 클라이언트 값은 신뢰하지 않음
  // 2) 대상 확인 (getMenuById, getPost → post.menu_id === menuId)
  // 3) 권한 확인 (getMenuPermission / canEditPost) → 실패 시 { ok: false, message }
  // 4) src/lib 호출 (try/catch → 에러 메시지 돌려주기)
  // 5) 성공하면 redirect (try 밖에서! redirect는 예외로 동작함)
}
```

클라이언트는 `useTransition` + `startTransition(async () => { const r = await action(...); if (!r.ok) setError(r.message) })` 형태로 씁니다.
성공하면 redirect되므로 결과는 실패할 때만 돌아옵니다.

### 7-5. 관리자 화면

- 페이지는 `<AdminPage title="...">{children}</AdminPage>`로 감쌉니다. children은 `requireAdmin()`을 통과한 뒤에만 그려집니다.
  **page 함수 본문(AdminPage 밖)에서 데이터를 조회하지 마세요.** 검사보다 먼저 실행됩니다.
- `admin/layout.tsx`에서는 권한을 검사하지 않습니다(레이아웃은 페이지를 이동할 때 다시 실행되지 않음).
- 관리자 Server Action은 **첫 줄에 `await requireAdmin()`** 을 둡니다. 저장 후 `refresh()`로 화면을 다시 조회하고,
  메뉴를 바꾸면 `updateTag("menus")`로 사이트 메뉴 캐시를 바로 만료합니다.
- 관리자 데이터 로직은 `src/lib/admin/`에 둡니다. 사이트 화면에서는 import하지 않습니다.

### 7-6. 캐시와 Suspense

- `getCurrentUser`와 쿠키 클라이언트(`lib/supabase/server.ts`)는 `await io()`로 prerender에서 빠집니다.
  그래서 **사용자나 권한에 따라 달라지는 컴포넌트는 반드시 `<Suspense>` 안**에 둡니다(없으면 빌드 에러).
- 권한에 따라 결과가 달라지는 데이터(게시글, 파일)는 `"use cache"`로 캐시하지 않습니다. 모두에게 같은 메뉴만 캐시합니다.

---

## 8. 새 기능 체크리스트

- [ ] 데이터 접근은 `src/lib/*.ts`(`import "server-only"`)에, 화면에서는 Supabase를 직접 호출하지 않음
- [ ] 쿠키 클라이언트를 쓰는 컴포넌트는 `<Suspense>` 안
- [ ] Server Action: 형식 검사 → 대상 확인 → 권한 확인 → lib 호출 → (try 밖) redirect
- [ ] 새 테이블에는 RLS를 켜고 `has_menu_permission` 또는 `is_admin`으로 정책 작성. `getMenuPermission` 규칙과 맞추기
- [ ] 파일: `/file/{id}` 주소만 저장, 업로드는 서명 URL PUT, 연결은 저장할 때 `attachFiles`
- [ ] HTML 본문: 저장·표시 모두 `sanitizePostHtml`. 서식을 추가하면 6-5의 네 곳을 같이 수정
- [ ] 클라이언트·서버 공용 규칙(`*-rules.ts`)은 `server-only`를 붙이지 않고 비밀 값을 넣지 않음
- [ ] DB를 바꿨으면 `src/types/database.ts` 다시 생성 ([SETUP.md](../SETUP.md) 10장)

## 9. 알려진 한계 (자세한 내용은 REVIEW.md)

- 업로드 후 저장하지 않으면 `post_id` null인 파일 행과 R2 객체가 남습니다. 정리 작업이 아직 없습니다.
- 메뉴 관리자(can_admin)가 남의 글을 지우면 R2 객체는 지워지지만 `files` 행은 남습니다(`files_delete` 정책이 올린 사람/사이트 관리자만 허용).
- 작성자가 나중에 그 메뉴의 쓰기 권한을 잃으면, 수정 버튼은 보이지만 저장은 RLS(`posts_update` with check)에서 막힙니다.
- 공지(`is_notice`)는 Server Action에서만 확인합니다. DB 정책은 막지 않습니다.
- R2 SDK가 Node 22 이상을 요구합니다(Node 20에서는 경고만 나고 동작은 함).
