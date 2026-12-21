import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-center gap-4 bg-sky-50 px-6 text-center">
      <p className="text-lg font-semibold text-sky-900">없는 페이지예요</p>
      <Link href="/" className="inline-flex min-h-11 items-center rounded-xl bg-sky-700 px-6 font-semibold text-white">
        홈으로
      </Link>
    </main>
  );
}
