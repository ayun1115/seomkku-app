import { createBrowserClient } from "@supabase/ssr";

// 브라우저에서 쓰는 Supabase 연결. 공개용(anon/publishable) 키만 사용한다.
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("Supabase 환경변수가 없어요 (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)");
  }
  return createBrowserClient(url, key);
}
