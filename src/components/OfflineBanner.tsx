"use client";

import { useOnline } from "@/lib/useOnline";

export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 bg-amber-500 px-4 py-2 text-center text-sm font-medium text-white">
      인터넷이 끊겼어요. 연결되면 다시 시도할 수 있어요.
    </div>
  );
}
