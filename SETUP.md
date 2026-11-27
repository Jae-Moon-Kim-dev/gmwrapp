# 개발 환경 설정 가이드 (처음 시작하는 분용)

광명우리교회 홈페이지(gmwrapp)를 **새 PC에서 처음 개발할 때** 따라 하는 문서입니다.
위에서부터 순서대로 하면 `http://localhost:3000`에서 사이트가 뜨고 로그인·글쓰기·파일 업로드까지 됩니다.

> 기준: Windows 10/11. macOS는 각 단계의 "macOS" 메모를 참고하세요.
> 프로젝트 구조와 규칙은 [.claude/ARCHITECTURE.md](.claude/ARCHITECTURE.md)에 있습니다.

---

## 0. 한눈에 보기

| 단계 | 할 일 | 확인 방법 |
|---|---|---|
| 1 | Git 설치 | `git --version` |
| 2 | Node.js 22 LTS 이상 설치 | `node -v`, `npm -v` |
| 3 | VS Code + 확장 설치 | ESLint 확장 동작 |
| 4 | 계정/권한 받기 (GitHub, Supabase, Cloudflare R2) | 각 대시보드 접속 |
| 5 | 저장소 받기 + 브랜치 이동 | `git status` |
| 6 | 패키지 설치 | `npm ci` |
| 7 | `.env.local` 작성 | `scripts/check-r2.mjs` 통과 |
| 8 | 개발 서버 실행 | `npm run dev` → localhost:3000 |
| 9 | 내 계정 만들고 관리자로 올리기 | `/admin` 접속 |

---

## 1. Git 설치

1. https://git-scm.com/download/win 에서 **64-bit Git for Windows Setup** 다운로드 후 설치
   - 설치 옵션은 기본값으로 두면 됩니다. 아래 두 개만 확인하세요.
   - *Default editor*: 편한 것으로 (VS Code 추천)
   - *Line ending*: **"Checkout Windows-style, commit Unix-style line endings"** (기본값)
2. 설치 후 **새 터미널**(PowerShell)을 열고 확인

   ```powershell
   git --version
   # git version 2.4x.x.windows.x
   ```

3. 커밋에 남을 이름/이메일 설정 (한 번만)

   ```powershell
   git config --global user.name "홍길동"
   git config --global user.email "본인@example.com"
   ```

> macOS: `xcode-select --install` 또는 `brew install git`

---

## 2. Node.js 설치 (22 LTS 이상)

**Node.js 22 LTS 이상을 설치하세요.** npm은 Node에 같이 들어 있습니다.

- Next.js 16 최소 요구는 20.9이지만, `@supabase/*` 2.119와 R2용 `@aws-sdk/client-s3`가 **Node 22 이상**을 요구합니다.
  Node 20에서도 돌아가긴 하지만 `EBADENGINE`/`NodeVersionSupportWarning` 경고가 나고 SDK 업데이트가 막힙니다 ([.claude/REVIEW.md](.claude/REVIEW.md)).
- 기존 개발 PC는 아직 20.19.0입니다. 22로 올리는 중입니다.

### 방법 A. 설치 파일 (가장 간단)

1. https://nodejs.org 에서 **LTS** 버전 Windows Installer(.msi) 다운로드 → 설치
   - "Automatically install the necessary tools" 체크는 **안 해도 됩니다**.
2. 새 터미널에서 확인

   ```powershell
   node -v   # v22.x 이상
   npm -v    # 10.x
   ```

### 방법 B. nvm-windows (여러 Node 버전을 쓸 때)

1. https://github.com/coreybutler/nvm-windows/releases 에서 `nvm-setup.exe` 설치
   - 이미 Node가 설치되어 있으면 먼저 제거하세요.
2. 관리자 권한 PowerShell에서

   ```powershell
   nvm install 22
   nvm use 22
   node -v
   ```

> macOS: `brew install nvm` 후 `nvm install 22`, 또는 nodejs.org 설치 파일

### PowerShell에서 `npm` 실행이 막힐 때

`npm.ps1 파일을 로드할 수 없습니다... 스크립트를 실행할 수 없으므로` 오류가 나면 한 번만 실행:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

---

## 3. 에디터 (VS Code)

1. https://code.visualstudio.com 설치
2. 확장 설치 (Ctrl+Shift+X)
   - **ESLint** (`dbaeumer.vscode-eslint`) — 프로젝트의 `eslint.config.mjs` 규칙 표시
   - (선택) **GitLens**, **Korean Language Pack**
3. TypeScript 버전: 파일 하나를 연 뒤 `Ctrl+Shift+P` → *TypeScript: Select TypeScript Version* → **Use Workspace Version**

> 코드 스타일: 세미콜론 없음, 큰따옴표, 들여쓰기 2칸. Prettier 설정은 없으니 주변 코드에 맞춰 주세요.

---

## 4. 계정 / 권한 받기

이 프로젝트는 **이미 만들어진 클라우드 서비스**를 함께 씁니다. 로컬에 DB를 따로 띄우지 않습니다.
아래 세 가지를 관리자(저장소 주인)에게 요청하세요.

| 서비스 | 무엇을 | 왜 필요한가 |
|---|---|---|
| **GitHub** | 저장소 `Jae-Moon-Kim-dev/gmwrapp` Collaborator 초대 | 코드 받기 / 푸시 |
| **Supabase** | 조직(Organization) 멤버 초대 → 프로젝트 `jkxgmdcxippogqrprwnv` | DB·로그인. URL과 Publishable key 확인, SQL 실행, 타입 생성 |
| **Cloudflare R2** | 버킷 `gmwrchurch` 전용 API 토큰 (Access Key ID / Secret) | 첨부파일·이미지 업로드 |

- R2 토큰은 관리자가 *Cloudflare 대시보드 > R2 > API 토큰 관리 > Create API token* 에서
  권한 **Object Read & Write**, 버킷 **gmwrchurch만** 지정해서 만들어 줍니다.
  Secret은 만들 때 한 번만 보이므로 안전한 방법(메신저 비밀 대화 등)으로 받으세요.
- Supabase **secret key(`sb_secret_...`)는 받지도 쓰지도 않습니다.** Publishable key만 씁니다.

---

## 5. 저장소 받기

작업 폴더(예: `C:\projects`)에서:

```powershell
cd C:\projects
git clone https://github.com/Jae-Moon-Kim-dev/gmwrapp.git
cd gmwrapp

# 현재 개발은 feature/supabase-rebuild 브랜치에서 진행합니다 (master는 예전 버전)
git checkout feature/supabase-rebuild
git pull
```

처음 `git clone`/`push` 할 때 GitHub 로그인 창이 뜨면 브라우저로 로그인하면 됩니다(Git Credential Manager).

VS Code로 열기:

```powershell
code .
```

---

## 6. 패키지 설치

```powershell
npm ci
```

- `npm ci`는 `package-lock.json`에 적힌 버전 그대로 설치합니다. 처음엔 이걸 쓰세요.
- 새 패키지를 추가할 때만 `npm install 패키지명` (그러면 `package-lock.json`도 함께 커밋)
- yarn / pnpm은 쓰지 않습니다.

주요 버전: Next.js **16.4.6**, React **19.3**, MUI **9**, TypeScript 5

> 이 Next.js는 학습 자료·블로그 글과 API가 다를 수 있습니다(예: `middleware.ts` → `proxy.ts`).
> 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 문서를 확인하세요.

---

## 7. 환경 변수 (`.env.local`)

`.env.example`을 복사해서 `.env.local`을 만듭니다.

```powershell
Copy-Item .env.example .env.local
```

`.env.local`을 열고 값을 채웁니다.

```ini
# Supabase 대시보드 > 프로젝트 > Connect (또는 Project Settings > API Keys)
NEXT_PUBLIC_SUPABASE_URL=https://jkxgmdcxippogqrprwnv.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...   # ← 실제 값으로

# Cloudflare R2 (서버 전용, NEXT_PUBLIC_ 붙이지 말 것)
R2_ACCOUNT_ID=3465ea10a797191dcbe05c9bac1a4cd2
R2_ACCESS_KEY_ID=...        # ← 4단계에서 받은 값
R2_SECRET_ACCESS_KEY=...    # ← 4단계에서 받은 값
R2_BUCKET=gmwrchurch
```

주의:

- `.env*` 파일은 `.gitignore`로 **커밋되지 않습니다** (`.env.example`만 예외). 키를 `.env.example`에 적지 마세요.
- `NEXT_PUBLIC_`이 붙은 값은 브라우저에 노출됩니다. 비밀 키에는 절대 붙이지 않습니다.
- 폴더에 `.env.development`, `.env.production`(`NEXT_PUBLIC_ROOT_DOMAIN` 등)이 있다면 예전 버전의 파일입니다. 지금 코드는 쓰지 않으니 무시해도 됩니다.
- `.env.local`을 바꾸면 **dev 서버를 껐다 켜야** 반영됩니다.

### R2 연결 확인

```powershell
node --env-file=.env.local scripts/check-r2.mjs
```

정상이면:

```
업로드 OK: _check/....txt
서명 URL 읽기: OK
삭제 OK
```

`R2_* 환경 변수가 비어 있습니다`가 나오면 `.env.local` 값을, `Access Denied`가 나오면 토큰 권한·버킷 지정을 확인하세요.

---

## 8. 개발 서버 실행

```powershell
npm run dev
```

브라우저에서 http://localhost:3000 접속 → 헤더 메뉴와 홈 화면이 보이면 성공입니다.

| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 (코드 저장하면 자동 반영) |
| `npm run lint` | ESLint 검사 |
| `npm run build` | 운영 빌드. **커밋/PR 전에 한 번 돌려 보세요** (Suspense 누락 같은 오류는 빌드에서만 잡힘) |
| `npm run start` | `build` 결과물 실행 |

- 포트는 꼭 **3000**을 쓰세요. R2 버킷 CORS가 `localhost:3000`만 허용하므로 다른 포트에선 파일 업로드가 실패합니다.
- 같은 와이파이의 휴대폰으로 확인할 때는 화면 보기만 되고 업로드는 안 될 수 있습니다(같은 CORS 이유).

---

## 9. 내 계정 만들기 + 관리자 권한

이 사이트는 **승인제**입니다. 가입하면 `guest`(승인 대기)로 만들어지고, 관리자가 `member`/`admin`으로 올려 줍니다.

1. http://localhost:3000/signup 에서 가입
   - 이메일 인증이 켜져 있으면 받은 메일의 링크를 누릅니다. 링크는 가입한 주소(localhost:3000)로 돌아옵니다.
   - 링크가 동작하지 않으면 Supabase 대시보드 *Authentication > URL Configuration > Redirect URLs*에
     `http://localhost:3000/**`가 있는지 확인하세요.
2. 이미 관리자가 있으면: 관리자에게 *관리자 > 회원 관리*에서 역할을 바꿔 달라고 요청
3. 관리자가 아무도 없거나 직접 해야 하면: Supabase 대시보드 *SQL Editor*에서 실행

   ```sql
   update public.profiles
   set role_id = (select id from public.roles where code = 'admin')
   where id = (select id from auth.users where email = '내이메일@example.com');
   ```

   (SQL Editor는 로그인 사용자 없이 실행되므로 역할 변경 방지 트리거에 막히지 않습니다.)
4. 로그아웃 후 다시 로그인 → http://localhost:3000/admin 이 열리면 끝

---

## 10. 개발하면서 자주 하는 일

### 브랜치 / 커밋

```powershell
git checkout feature/supabase-rebuild
git pull
git checkout -b feature/내작업이름     # 작업 브랜치
# ... 작업 ...
npm run lint; npm run build
git add .
git commit -m "feat: 무엇을 했는지"
git push -u origin feature/내작업이름  # 그다음 GitHub에서 PR
```

커밋 메시지는 `feat:`, `fix:`, `docs:` 등으로 시작합니다 (기존 커밋 참고).

### DB 테이블을 바꾼 뒤 타입 다시 만들기

스키마는 Supabase 대시보드(또는 SQL Editor)에서 바꿉니다. 바꾼 뒤 TypeScript 타입을 다시 만듭니다.

```powershell
npx supabase login     # 처음 한 번, 브라우저로 로그인
npx supabase gen types typescript --project-id jkxgmdcxippogqrprwnv > src/types/database.ts
```

> PowerShell 5의 `>`는 UTF-16으로 저장될 수 있습니다. 파일이 깨지면 아래처럼 실행하세요.
>
> ```powershell
> npx supabase gen types typescript --project-id jkxgmdcxippogqrprwnv | Out-File -Encoding utf8 src/types/database.ts
> ```
>
> 첫 줄의 안내 주석(`// Supabase에서 자동 생성한 DB 타입입니다...`)은 다시 붙여 주세요.

**주의:** 로컬 DB가 없고 모두 같은 Supabase 프로젝트를 씁니다. 테이블 삭제, RLS 정책 변경, 데이터 대량 수정은
실제 사이트 데이터에 바로 영향을 주므로 미리 공유하고 하세요.

### 문서

- 구조·규칙: [.claude/ARCHITECTURE.md](.claude/ARCHITECTURE.md)
- 파일(R2) 업로드/다운로드, 에디터, 권한 패턴: [.claude/PATTERNS.md](.claude/PATTERNS.md)
- 알려진 문제 / 나중에 고칠 것: [.claude/REVIEW.md](.claude/REVIEW.md) — 새로 발견한 문제는 여기에 추가

---

## 11. 문제 해결

| 증상 | 원인 / 해결 |
|---|---|
| `node`/`git`을 찾을 수 없음 | 설치 후 터미널(VS Code 포함)을 **완전히 닫고 다시** 열기 |
| `npm.ps1 ... 스크립트를 실행할 수 없으므로` | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| `npm ci` 실패 (`EBADENGINE`, 문법 오류) | Node 버전이 낮음 → 22 이상으로 |
| 실행 직후 `NEXT_PUBLIC_SUPABASE_URL ...` 관련 에러 | `.env.local` 없음/오타 → 7단계 확인 후 dev 서버 재시작 |
| 메뉴·글이 하나도 안 나옴 | Supabase URL/키가 다른 프로젝트 것인지 확인 |
| 파일 업로드 실패 (브라우저 콘솔에 CORS) | 포트가 3000이 아님, 또는 R2 키 오류 → `check-r2.mjs` 실행 |
| 빌드 에러 `Uncached data was accessed outside of <Suspense>` | 쿠키를 읽는 컴포넌트(`getCurrentUser`, 게시글 조회)를 `<Suspense>` 안으로 |
| `/admin` 들어가면 `/login`으로 감 | 로그인 안 됨 → 로그인 후에도 그렇다면 9단계(관리자 권한) |
| 인증 메일 링크가 오류 | Supabase *Redirect URLs*에 `http://localhost:3000/**` 추가 |
| 화면이 이상하게 캐시됨 | dev 서버 끄고 `.next` 폴더 삭제 후 `npm run dev` |
