// 기억(사진 + 이름 + 메모)을 저장하기 전에 쓰는 검사·계산 도구들.
// DB(schema.sql)의 제한과 같은 값을 쓴다: 이름 1~40자, 메모 500자 이하.

export const TITLE_MAX = 40;
export const NOTE_MAX = 500;
export const PHOTO_MAX_SIDE = 1280; // 사진의 긴 변을 이 크기 안으로 줄인다
export const PHOTO_PICK_LIMIT = 15 * 1024 * 1024; // 고르는 원본 사진은 15MB까지
export const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type MemoryInput = { title: string; note: string };
export type MemoryErrors = Partial<Record<"title" | "note" | "photo", string>>;

export function validateMemory(input: MemoryInput, photo: { type: string; size: number } | null): MemoryErrors {
  const errors: MemoryErrors = {};
  const title = input.title.trim();
  if (!photo) errors.photo = "사진을 골라 주세요.";
  else if (!ALLOWED_TYPES.includes(photo.type)) errors.photo = "jpg, png, webp 사진만 올릴 수 있어요.";
  else if (photo.size > PHOTO_PICK_LIMIT) errors.photo = "사진이 너무 커요. 15MB 이하로 골라 주세요.";

  if (title.length < 1) errors.title = "이름을 적어 주세요.";
  else if (title.length > TITLE_MAX) errors.title = `이름은 ${TITLE_MAX}자까지 적을 수 있어요.`;

  if (input.note.length > NOTE_MAX) errors.note = `메모는 ${NOTE_MAX}자까지 적을 수 있어요.`;
  return errors;
}

/** 긴 변이 max를 넘으면 비율을 지켜서 줄인 크기를 돌려준다. (작은 사진은 그대로) */
export function fitSize(width: number, height: number, max = PHOTO_MAX_SIDE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** 저장소(Storage)에 올릴 경로. 첫 폴더가 내 id여야 보안 규칙(RLS)을 통과한다. */
export function photoPath(userId: string, id: string): string {
  return `${userId}/${id}.jpg`;
}
