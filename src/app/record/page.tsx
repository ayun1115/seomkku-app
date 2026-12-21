import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { RecordForm } from "@/components/RecordForm";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata = { title: "기억 남기기 · 섬꾸" };

export default function RecordPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col gap-4 bg-sky-50 px-5 py-8">
      <header>
        <h1 className="text-2xl font-bold text-sky-900">기억 남기기</h1>
        <p className="text-sm text-sky-800">사진과 메모가 섬에 남는 기억이 돼요.</p>
      </header>
      <Suspense fallback={<p role="status" className="animate-pulse text-center text-sky-700">불러오는 중…</p>}>
        <RecordGate />
      </Suspense>
    </main>
  );
}

async function RecordGate() {
  await connection();
  if (!isSupabaseConfigured()) {
    return (
      <p role="alert" className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-800">
        아직 서버 설정(Supabase)이 연결되지 않았어요.
      </p>
    );
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return <RecordForm userId={data.user.id} />;
}
