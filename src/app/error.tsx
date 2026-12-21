"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-center gap-4 bg-sky-50 px-6 text-center">
      <p role="alert" className="text-lg font-semibold text-red-700">
        문제가 생겼어요
      </p>
      <p className="text-sm text-slate-600">잠시 뒤 다시 시도해 주세요.</p>
      <button onClick={reset} className="min-h-11 rounded-xl bg-sky-700 px-6 font-semibold text-white">
        다시 시도
      </button>
    </main>
  );
}
