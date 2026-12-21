"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage, validatePassword, PASSWORD_MIN } from "@/lib/password";
import { useOnline } from "@/lib/useOnline";

const inputClass =
  "min-h-11 rounded-xl border border-slate-300 px-3 text-base outline-none focus:border-sky-500";

export function ResetPasswordForm() {
  const router = useRouter();
  const online = useOnline();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "saving") return;
    const problem = validatePassword(password, confirm);
    if (problem) {
      setStatus("error");
      return setMessage(problem);
    }
    setStatus("saving");
    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setStatus("error");
      return setMessage(authErrorMessage(error));
    }
    setStatus("done");
    router.refresh();
  }

  if (status === "done") {
    return (
      <section role="status" className="flex flex-col items-center gap-3 rounded-2xl bg-white p-6 text-center shadow-sm">
        <p className="text-lg font-semibold text-sky-900">비밀번호를 저장했어요 🔐</p>
        <p className="text-sm text-slate-600">이제 이메일과 비밀번호로 로그인할 수 있어요.</p>
        <button
          type="button"
          onClick={() => router.replace("/")}
          className="min-h-11 w-full rounded-xl bg-sky-700 px-4 font-semibold text-white"
        >
          홈으로
        </button>
      </section>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm">
      <label htmlFor="password" className="text-sm font-medium text-slate-700">
        새 비밀번호
      </label>
      <input
        id="password"
        type="password"
        autoComplete="new-password"
        placeholder={`${PASSWORD_MIN}자 이상, 영문+숫자`}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={inputClass}
      />
      <label htmlFor="confirm" className="text-sm font-medium text-slate-700">
        새 비밀번호 확인
      </label>
      <input
        id="confirm"
        type="password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        className={inputClass}
      />
      {status === "error" && (
        <p role="alert" className="text-sm text-red-600">
          {message}
        </p>
      )}
      {!online && <p className="text-sm text-amber-700">지금은 인터넷이 끊겨 있어요.</p>}
      <button
        type="submit"
        disabled={status === "saving" || !online}
        className="min-h-11 rounded-xl bg-sky-700 px-4 font-semibold text-white disabled:opacity-50"
      >
        {status === "saving" ? "저장하는 중…" : "비밀번호 저장"}
      </button>
    </form>
  );
}
