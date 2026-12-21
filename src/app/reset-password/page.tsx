import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata = { title: "비밀번호 설정 · 섬꾸" };

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col justify-center gap-4 bg-sky-50 px-5 py-8">
      <header className="text-center">
        <h1 className="text-2xl font-bold text-sky-900">비밀번호 설정</h1>
        <p className="text-sm text-sky-800">메일 링크로 만든 계정도 비밀번호를 정할 수 있어요.</p>
      </header>
      <Suspense fallback={<p role="status" className="animate-pulse text-center text-sky-700">불러오는 중…</p>}>
        <Gate />
      </Suspense>
    </main>
  );
}

async function Gate() {
  await connection();
  if (!isSupabaseConfigured()) {
    return (
      <p role="alert" className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-800">
        아직 서버 설정(Supabase)이 연결되지 않았어요.
      </p>
    );
  }
  const { data } = await (await createClient()).auth.getUser();
  if (!data.user) redirect("/login");
  return <ResetPasswordForm />;
}
