import { describe, expect, it } from "vitest";
import { authErrorMessage, validatePassword } from "./password";

describe("validatePassword", () => {
  it("올바른 비밀번호", () => expect(validatePassword("abcd1234")).toBeNull());
  it("너무 짧음", () => expect(validatePassword("ab12")).toMatch(/8자/));
  it("숫자 없음", () => expect(validatePassword("abcdefgh")).toMatch(/영문자와 숫자/));
  it("영문 없음", () => expect(validatePassword("12345678")).toMatch(/영문자와 숫자/));
  it("확인 칸이 다르면 오류", () => expect(validatePassword("abcd1234", "abcd12345")).toMatch(/달라요/));
  it("확인 칸이 같으면 통과", () => expect(validatePassword("abcd1234", "abcd1234")).toBeNull());
  it("너무 김", () => expect(validatePassword("a1".repeat(40))).toMatch(/72자/));
});

describe("authErrorMessage", () => {
  it("로그인 정보 틀림", () => expect(authErrorMessage({ code: "invalid_credentials" })).toMatch(/맞지 않아요/));
  it("메일 인증 전", () => expect(authErrorMessage({ message: "Email not confirmed" })).toMatch(/메일 인증/));
  it("이미 가입", () => expect(authErrorMessage({ message: "User already registered" })).toMatch(/이미 가입/));
  it("너무 자주", () => expect(authErrorMessage({ message: "email rate limit exceeded" })).toMatch(/너무 자주/));
  it("모르는 오류는 일반 안내", () => expect(authErrorMessage({ message: "???" })).toMatch(/다시 시도/));
  it("값이 없어도 안전", () => expect(authErrorMessage(null)).toMatch(/다시 시도/));
});
