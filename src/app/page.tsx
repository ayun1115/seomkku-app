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
  let memories: { id: string; title: string }[] = [];
  let listError = false;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    email = data.user?.email ?? null;
    if (email) {
      const res = await supabase.from("memories").select("id, title").order("created_at", { ascending: false }).limit(30);
      if (res.error) listError = true;
      else memories = res.data ?? [];
    }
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
      {listError ? (
        <p role="alert" className="text-sm text-red-600">
          기억 목록을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.
        </p>
      ) : memories.length === 0 ? (
        <p className="text-sm text-slate-500">아직 남긴 기억이 없어요. 첫 기억을 남겨 보세요!</p>
      ) : (
        <ul className="w-full divide-y divide-slate-100 text-left" aria-label="내 기억 목록">
          {memories.map((m) => (
            <li key={m.id} className="min-h-11 py-3 text-slate-700">
              {m.title}
            </li>
          ))}
        </ul>
      )}
      <Link
        href="/record"
        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-sky-700 px-6 font-semibold text-white"
      >
        기억 남기기
      </Link>
      <Link href="/reset-password" className="inline-flex min-h-11 items-center text-sm text-sky-800 underline">
        비밀번호 설정/변경
      </Link>
      <form action="/auth/signout" method="post">
        <button type="submit" className="min-h-11 rounded-xl border border-sky-200 px-5 text-sky-800">
          로그아웃
        </button>
      </form>
    </section>
  );
}
