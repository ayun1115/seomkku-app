export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // 이보다 길면 서버가 뒷부분을 잘라 버리는 한계

/** 비밀번호 규칙 검사. 문제가 없으면 null, 있으면 안내 문구를 돌려준다. */
export function validatePassword(password: string, confirm?: string): string | null {
  if (password.length < PASSWORD_MIN) return `비밀번호는 ${PASSWORD_MIN}자 이상이어야 해요.`;
  if (password.length > PASSWORD_MAX) return `비밀번호는 ${PASSWORD_MAX}자 이하로 해 주세요.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "영문자와 숫자를 함께 넣어 주세요.";
  if (confirm !== undefined && password !== confirm) return "비밀번호가 서로 달라요.";
  return null;
}

/** Supabase 오류를 쉬운 한국어로 바꾼다. (오류 코드나 문장 일부로 판단) */
export function authErrorMessage(err: { code?: string; message?: string } | null | undefined): string {
  const code = err?.code ?? "";
  const text = err?.message ?? "";
  if (code === "invalid_credentials" || /invalid login credentials/i.test(text)) return "이메일 또는 비밀번호가 맞지 않아요.";
  if (code === "email_not_confirmed" || /not confirmed/i.test(text)) return "메일 인증이 아직이에요. 받은 메일의 링크를 먼저 눌러 주세요.";
  if (code === "user_already_exists" || /already registered/i.test(text)) return "이미 가입된 이메일이에요. 로그인해 주세요.";
  if (code === "weak_password" || /password/i.test(text) && /(weak|short|least)/i.test(text)) return "비밀번호가 너무 약해요. 조금 더 길고 복잡하게 만들어 주세요.";
  if (code === "over_email_send_rate_limit" || /rate limit|security purposes/i.test(text)) return "메일을 너무 자주 보냈어요. 1분쯤 뒤에 다시 눌러 주세요.";
  return "처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
}
