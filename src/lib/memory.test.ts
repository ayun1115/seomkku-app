import { describe, expect, it } from "vitest";
import { fitSize, photoPath, validateMemory, NOTE_MAX, TITLE_MAX } from "./memory";

const okPhoto = { type: "image/jpeg", size: 1000 };

describe("validateMemory", () => {
  it("모두 올바르면 오류 없음", () => {
    expect(validateMemory({ title: "돌담 카페", note: "맛있었다" }, okPhoto)).toEqual({});
  });
  it("사진이 없으면 오류", () => {
    expect(validateMemory({ title: "a", note: "" }, null).photo).toBeTruthy();
  });
  it("지원하지 않는 사진 형식", () => {
    expect(validateMemory({ title: "a", note: "" }, { type: "image/gif", size: 10 }).photo).toBeTruthy();
  });
  it("너무 큰 사진", () => {
    expect(validateMemory({ title: "a", note: "" }, { type: "image/png", size: 16 * 1024 * 1024 }).photo).toBeTruthy();
  });
  it("이름이 비었거나 공백뿐이면 오류", () => {
    expect(validateMemory({ title: "   ", note: "" }, okPhoto).title).toBeTruthy();
  });
  it("이름·메모 길이 제한", () => {
    expect(validateMemory({ title: "가".repeat(TITLE_MAX + 1), note: "" }, okPhoto).title).toBeTruthy();
    expect(validateMemory({ title: "a", note: "가".repeat(NOTE_MAX + 1) }, okPhoto).note).toBeTruthy();
    expect(validateMemory({ title: "가".repeat(TITLE_MAX), note: "가".repeat(NOTE_MAX) }, okPhoto)).toEqual({});
  });
});

describe("fitSize", () => {
  it("작은 사진은 그대로", () => expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 }));
  it("큰 가로 사진은 비율대로 줄임", () => expect(fitSize(4000, 3000)).toEqual({ width: 1280, height: 960 }));
  it("큰 세로 사진은 비율대로 줄임", () => expect(fitSize(3000, 4000)).toEqual({ width: 960, height: 1280 }));
});

describe("photoPath", () => {
  it("내 폴더 아래에 저장", () => expect(photoPath("u1", "p1")).toBe("u1/p1.jpg"));
});
