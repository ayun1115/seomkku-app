import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-center gap-4 bg-sky-50 px-6 text-center">
      <h1 className="text-3xl font-bold text-sky-900">섬꾸</h1>
      <p className="text-sky-800">내 제주 기억으로 꾸미는 나만의 섬</p>
      {/* 로그인 상태는 요청마다 달라서, 이 부분만 따로 불러온다 (그동안 "불러오는 중" 표시) */}
      <Suspense fallback={<p role="status" className="animate-pulse text-sm text-sky-700">불러오는 중…</p>}>
        <AuthPanel />
      </Suspense>
    </main>
  );
}

async function AuthPanel() {
  if (!isSupabaseConfigured()) {
    return (
      <p role="alert" className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-800">
        아직 서버 설정(Supabase)이 연결되지 않았어요.
      </p>
    );
  }

  // 요청마다 달라지는 부분임을 Next.js에 먼저 알린다. (try 안에 두면 이 신호가 catch에 삼켜져서 오류가 나요)
  await connection();

  let email: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    email = data.user?.email ?? null;
  } catch {
    return (
      <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm text-red-700">
        로그인 상태를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.
      </p>
    );
  }

  if (!email) {
    return (
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-sky-700 px-6 font-semibold text-white"
      >
        로그인하고 시작하기
      </Link>
    );
  }

  return (
    <section className="flex w-full flex-col items-center gap-3 rounded-2xl bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-600">
        <b className="break-all">{email}</b> 님, 환영해요!
      </p>
      <p className="text-sm text-slate-500">아직 남긴 기억이 없어요. 곧 첫 기억을 남길 수 있어요.</p>
      <form action="/auth/signout" method="post">
        <button type="submit" className="min-h-11 rounded-xl border border-sky-200 px-5 text-sky-800">
          로그아웃
        </button>
      </form>
    </section>
  );
}
