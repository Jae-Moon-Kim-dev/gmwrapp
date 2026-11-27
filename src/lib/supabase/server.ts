// 서버(Server Component, Server Action, Route Handler)에서 쓰는 Supabase 클라이언트
// 로그인 쿠키를 읽기 때문에 RLS가 "로그인한 사용자" 기준으로 적용됩니다.
import "server-only"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { io } from "next/cache"
import type { Database } from "@/types/database"
import { SUPABASE_URL, SUPABASE_KEY } from "./env"

export async function createClient() {
  const cookieStore = await cookies()
  // 이 클라이언트는 쿼리마다 세션 토큰 만료를 확인하느라 Date.now()를 씁니다.
  // partialPrefetching에서는 cookies() 뒤도 prerender되므로 io()로 prerender에서 제외합니다.
  // (요청 중이나 Server Action에서는 바로 resolve되어 영향 없음)
  await io()

  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // Server Component에서는 쿠키를 쓸 수 없어 무시합니다.
          // 세션 갱신은 proxy.ts가 담당합니다.
        }
      },
    },
  })
}
