import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { LoginForm } from "@/components/LoginForm";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata = { title: "로그인 · 섬꾸" };

export default function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-dvh max-w-[430px] items-center justify-center bg-sky-50">
          <p role="status" className="animate-pulse text-sky-800">불러오는 중…</p>
        </main>
      }
    >
      <LoginGate searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginGate({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  // 요청마다 달라지는 부분임을 먼저 알린다 (미리 만들기 단계에서 시간 값을 읽는 오류 방지)
  await connection();
  const { error } = await searchParams;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) redirect("/");
  }
  return <LoginForm linkError={error === "link"} />;
}
