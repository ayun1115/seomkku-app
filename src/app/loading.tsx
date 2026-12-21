export default function Loading() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] items-center justify-center bg-sky-50" aria-busy="true">
      <p role="status" className="animate-pulse text-sky-800">
        불러오는 중…
      </p>
    </main>
  );
}
