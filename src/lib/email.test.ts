import { describe, expect, it } from "vitest";
import { isValidEmail, safeNextPath } from "./email";

describe("isValidEmail", () => {
  it("올바른 이메일", () => expect(isValidEmail(" a@b.co ")).toBe(true));
  it("골뱅이 없음", () => expect(isValidEmail("abc")).toBe(false));
  it("점 없음", () => expect(isValidEmail("a@b")).toBe(false));
  it("빈 값", () => expect(isValidEmail("")).toBe(false));
});

describe("safeNextPath", () => {
  it("내 사이트 경로는 허용", () => expect(safeNextPath("/island")).toBe("/island"));
  it("다른 사이트는 홈으로", () => {
    expect(safeNextPath("https://evil.com")).toBe("/");
    expect(safeNextPath("//evil.com")).toBe("/");
    expect(safeNextPath("/\\evil.com")).toBe("/");
  });
  it("없으면 홈", () => expect(safeNextPath(null)).toBe("/"));
});
