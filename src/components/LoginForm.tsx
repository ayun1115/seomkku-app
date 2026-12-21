"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isValidEmail } from "@/lib/email";
import { authErrorMessage, validatePassword, PASSWORD_MIN } from "@/lib/password";
import { useOnline } from "@/lib/useOnline";

type Mode = "login" | "signup" | "magic" | "forgot";
type Status = "idle" | "sending" | "sent" | "error";

const inputClass =
  "min-h-11 rounded-xl border border-slate-300 px-3 text-base outline-none focus:border-sky-500";

export function LoginForm({ linkError = false }: { linkError?: boolean }) {
  const router = useRouter();
  const online = useOnline();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<Status>(linkError ? "error" : "idle");
  const [message, setMessage] = useState(linkError ? "로그인 링크가 만료됐거나 이미 썼어요. 다시 받아 주세요." : "");
  const [sentKind, setSentKind] = useState<"signup" | "magic" | "reset">("magic");

  function fail(text: string) {
    setStatus("error");
    setMessage(text);
  }

  function changeMode(next: Mode) {
    setMode(next);
    setStatus("idle");
    setMessage("");
    setPassword("");
    setConfirm("");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    if (!isValidEmail(email)) return fail("이메일 주소를 다시 확인해 주세요.");
    if (mode === "signup") {
      const problem = validatePassword(password, confirm);
      if (problem) return fail(problem);
    }
    if (mode === "login" && password.length === 0) return fail("비밀번호를 입력해 주세요.");

    setStatus("sending");
    setMessage("");
    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback`;
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });
        if (error) throw error;
        setSentKind("reset");
        return setStatus("sent");
      }
      if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo } });
        if (error) throw error;
        setSentKind("magic");
        return setStatus("sent");
      }
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.replace("/");
        router.refresh();
        return;
      }
      // 회원가입
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: redirectTo },
      });
      if (error) throw error;
      // 이미 가입된 이메일이면 Supabase는 보안상 오류 대신 '빈 가입 정보'를 돌려준다
      if (data.user && data.user.identities?.length === 0) return fail("이미 가입된 이메일이에요. 로그인하거나, 비밀번호를 아직 안 정했다면 아래 \"비밀번호 설정/재설정\"을 눌러 주세요.");
      if (data.session) {
        router.replace("/"); // 메일 인증을 끈 설정이면 바로 로그인된다
        router.refresh();
        return;
      }
      setSentKind("signup");
      setStatus("sent");
    } catch (err) {
      fail(authErrorMessage(err as { code?: string; message?: string }));
    }
  }

  const busy = status === "sending";
  const title = { login: "로그인", signup: "회원가입", magic: "메일 링크로 로그인", forgot: "비밀번호 설정/재설정" }[mode];
  const submitLabel = busy
    ? "처리하는 중…"
    : mode === "signup"
      ? "가입하기"
      : mode === "magic"
        ? "로그인 링크 받기"
        : mode === "forgot"
          ? "설정 메일 받기"
          : "로그인";

  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col justify-center gap-6 bg-sky-50 px-6 py-10">
      <header className="text-center">
        <h1 className="text-3xl font-bold text-sky-900">섬꾸</h1>
        <p className="mt-1 text-sky-800">내 섬을 시작해요</p>
      </header>

      {status === "sent" ? (
        <section role="status" className="rounded-2xl bg-white p-5 text-center shadow-sm">
          <p className="text-lg font-semibold text-sky-900">메일을 보냈어요 📬</p>
          <p className="mt-2 text-sm text-slate-600">
            <b className="break-all">{email.trim()}</b> 받은편지함(스팸함도!)에서{" "}
            {sentKind === "signup"
              ? "인증 링크를 누르면 가입이 끝나요."
              : sentKind === "reset"
                ? "링크를 누르면 새 비밀번호를 정하는 화면이 열려요."
                : "링크를 누르면 로그인돼요."} 이 브라우저에서 열어 주세요.
          </p>
          <button
            type="button"
            onClick={() => changeMode("login")}
            className="mt-4 min-h-11 rounded-xl border border-sky-200 px-4 text-sky-800"
          >
            로그인 화면으로
          </button>
        </section>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm">
          {(mode === "login" || mode === "signup") && (
            <div role="tablist" aria-label="로그인 방법" className="grid grid-cols-2 gap-1 rounded-xl bg-sky-50 p-1">
              {(["login", "signup"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => changeMode(m)}
                  className={`min-h-11 rounded-lg font-medium ${mode === m ? "bg-white text-sky-900 shadow-sm" : "text-slate-500"}`}
                >
                  {m === "login" ? "로그인" : "회원가입"}
                </button>
              ))}
            </div>
          )}
          <h2 className="sr-only">{title}</h2>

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
            className={inputClass}
          />

          {(mode === "login" || mode === "signup") && (
            <>
              <label htmlFor="password" className="text-sm font-medium text-slate-700">
                비밀번호
              </label>
              <input
                id="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                placeholder={mode === "signup" ? `${PASSWORD_MIN}자 이상, 영문+숫자` : "비밀번호"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </>
          )}

          {mode === "signup" && (
            <>
              <label htmlFor="confirm" className="text-sm font-medium text-slate-700">
                비밀번호 확인
              </label>
              <input
                id="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={inputClass}
              />
            </>
          )}

          {status === "error" && (
            <p role="alert" className="text-sm text-red-600">
              {message}
            </p>
          )}
          {!online && <p className="text-sm text-amber-700">지금은 인터넷이 끊겨 있어요.</p>}

          <button
            type="submit"
            disabled={busy || !online}
            className="min-h-11 rounded-xl bg-sky-700 px-4 font-semibold text-white disabled:opacity-50"
          >
            {submitLabel}
          </button>

          {mode === "signup" && (
            <p className="text-xs text-slate-500">가입하면 인증 메일이 가요. 메일의 링크를 누르면 가입이 끝나요.</p>
          )}

          {mode === "forgot" && (
            <p className="text-xs text-slate-500">
              메일 링크로만 가입했거나 비밀번호를 잊었을 때 쓰세요. 메일의 링크를 누르면 새 비밀번호를 정할 수 있어요.
            </p>
          )}

          {mode === "login" && (
            <button type="button" onClick={() => changeMode("forgot")} className="min-h-11 text-sm text-sky-800 underline">
              비밀번호 설정/재설정
            </button>
          )}
          <button
            type="button"
            onClick={() => changeMode(mode === "magic" || mode === "forgot" ? "login" : "magic")}
            className="min-h-11 text-sm text-sky-800 underline"
          >
            {mode === "magic" || mode === "forgot" ? "← 비밀번호로 로그인하기" : "비밀번호 없이 메일 링크로 로그인"}
          </button>
        </form>
      )}
    </main>
  );
}
