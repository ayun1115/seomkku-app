// 섬은 5x5 = 25칸. 칸 번호는 0~24 (왼쪽 위부터 오른쪽으로, 아래로).
export const ISLAND_SIZE = 5;
export const SLOT_COUNT = ISLAND_SIZE * ISLAND_SIZE;

/** 비어 있는 칸 번호 목록을 돌려준다. */
export function freeSlots(usedSlots: number[]): number[] {
  const used = new Set(usedSlots);
  return Array.from({ length: SLOT_COUNT }, (_, i) => i).filter((i) => !used.has(i));
}

/** 칸 번호 -> (줄, 칸) 위치 */
export function slotToPosition(slot: number): { row: number; col: number } {
  if (!Number.isInteger(slot) || slot < 0 || slot >= SLOT_COUNT) {
    throw new RangeError(`칸 번호는 0~${SLOT_COUNT - 1} 이어야 해요: ${slot}`);
  }
  return { row: Math.floor(slot / ISLAND_SIZE), col: slot % ISLAND_SIZE };
}
