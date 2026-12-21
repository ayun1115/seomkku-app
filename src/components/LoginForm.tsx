"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isValidEmail } from "@/lib/email";
import { useOnline } from "@/lib/useOnline";

type Status = "idle" | "sending" | "sent" | "error";

export function LoginForm({ linkError = false }: { linkError?: boolean }) {
  const online = useOnline();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>(linkError ? "error" : "idle");
  const [message, setMessage] = useState(linkError ? "로그인 링크가 만료됐거나 이미 썼어요. 다시 받아 주세요." : "");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setStatus("error");
      setMessage("이메일 주소를 다시 확인해 주세요.");
      return;
    }
    setStatus("sending");
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      const text = err instanceof Error ? err.message : "";
      setMessage(
        /rate limit|security purposes/i.test(text)
          ? "메일을 너무 자주 보냈어요. 1분쯤 뒤에 다시 눌러 주세요."
          : "메일을 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.",
      );
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col justify-center gap-6 bg-sky-50 px-6 py-10">
      <header className="text-center">
        <h1 className="text-3xl font-bold text-sky-900">섬꾸</h1>
        <p className="mt-1 text-sky-800">로그인하고 내 섬을 시작해요</p>
      </header>

      {status === "sent" ? (
        <section role="status" className="rounded-2xl bg-white p-5 text-center shadow-sm">
          <p className="text-lg font-semibold text-sky-900">메일을 보냈어요 📬</p>
          <p className="mt-2 text-sm text-slate-600">
            <b>{email.trim()}</b> 받은편지함(스팸함도!)에서 링크를 눌러 주세요. 이 브라우저에서 열어야 로그인돼요.
          </p>
          <button
            type="button"
            onClick={() => setStatus("idle")}
            className="mt-4 min-h-11 rounded-xl border border-sky-200 px-4 text-sky-800"
          >
            다른 이메일로 다시
          </button>
        </section>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm">
          <label htmlFor="email" className="text-sm font-medium text-slate-700">
            이메일
          </label>
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={status === "error"}
            className="min-h-11 rounded-xl border border-slate-300 px-3 text-base outline-none focus:border-sky-500"
          />
          {status === "error" && (
            <p role="alert" className="text-sm text-red-600">
              {message}
            </p>
          )}
          {!online && <p className="text-sm text-amber-700">지금은 인터넷이 끊겨 있어요.</p>}
          <button
            type="submit"
            disabled={status === "sending" || !online}
            className="min-h-11 rounded-xl bg-sky-700 px-4 font-semibold text-white disabled:opacity-50"
          >
            {status === "sending" ? "보내는 중…" : "로그인 링크 받기"}
          </button>
          <p className="text-xs text-slate-500">비밀번호 없이, 메일로 온 링크를 누르면 로그인돼요.</p>
        </form>
      )}
    </main>
  );
}
