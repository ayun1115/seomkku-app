import { describe, expect, it } from "vitest";
import { freeSlots, slotToPosition, SLOT_COUNT } from "./island";

describe("island", () => {
  it("빈 칸을 돌려준다", () => {
    const free = freeSlots([0, 1, 24]);
    expect(free).toHaveLength(SLOT_COUNT - 3);
    expect(free).not.toContain(0);
  });
  it("칸 번호를 위치로 바꾼다", () => {
    expect(slotToPosition(7)).toEqual({ row: 1, col: 2 });
  });
  it("범위 밖이면 오류", () => {
    expect(() => slotToPosition(25)).toThrow(RangeError);
  });
});
