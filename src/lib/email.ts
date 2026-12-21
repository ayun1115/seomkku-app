/** 아주 기본적인 이메일 모양 검사 (진짜 확인은 메일 도착으로 한다). */
export function isValidEmail(value: string): boolean {
  const v = value.trim();
  return v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
}

/** 로그인 후 돌아갈 주소를 안전하게 고른다 (다른 사이트로 새지 않게 내 사이트 안 경로만 허용). */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  return next;
}
