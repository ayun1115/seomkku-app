import { NextResponse, type NextRequest } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  // 303: 로그아웃 뒤에는 GET으로 홈을 다시 연다
  return NextResponse.redirect(new URL("/", request.url), 303);
}
