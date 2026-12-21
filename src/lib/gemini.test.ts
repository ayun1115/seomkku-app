import { describe, expect, it } from "vitest";
import { PROMPT, buildRequestBody, parseGeminiText } from "./gemini";

const wrap = (text: string) => ({ candidates: [{ content: { parts: [{ text }] } }] });

describe("parseGeminiText", () => {
  it("깨끗한 JSON", () => {
    expect(parseGeminiText(wrap('{"kind":"house","floors":2}'))).toEqual({ kind: "house", floors: 2 });
  });
  it("```json 울타리가 붙어도 읽는다", () => {
    expect(parseGeminiText(wrap('```json\n{"kind":"cafe"}\n```'))).toEqual({ kind: "cafe" });
  });
  it("앞뒤에 설명이 붙어도 JSON만 꺼낸다", () => {
    expect(parseGeminiText(wrap('여기 있어요: {"kind":"barn"} 끝'))).toEqual({ kind: "barn" });
  });
  it("글이 없거나 깨지면 null", () => {
    expect(parseGeminiText({})).toBeNull();
    expect(parseGeminiText(wrap("설계도를 만들 수 없어요"))).toBeNull();
    expect(parseGeminiText(wrap("{깨진 json"))).toBeNull();
  });
});

describe("buildRequestBody", () => {
  it("사진과 안내문이 들어가고, 결과는 JSON으로 고정된다", () => {
    const body = buildRequestBody("QUJD", "image/jpeg", "돌담 카페", "맛있었다");
    const parts = body.contents[0].parts;
    expect(parts[0]).toEqual({ inlineData: { mimeType: "image/jpeg", data: "QUJD" } });
    expect((parts[1] as { text: string }).text).toContain("돌담 카페");
    expect(body.generationConfig.responseMimeType).toBe("application/json");
  });
  it("너무 긴 제목·메모는 잘라서 보낸다", () => {
    const body = buildRequestBody("x", "image/jpeg", "가".repeat(100), "나".repeat(1000));
    const text = (body.contents[0].parts[1] as { text: string }).text;
    // 안내문(PROMPT) 길이를 빼면 제목·메모는 각각 40자, 200자까지만 들어간다
    expect(text.length).toBeLessThan(PROMPT.length + 400);
  });
});

import { isTransientStatus } from "./gemini";

describe("isTransientStatus", () => {
  it("서버가 바쁜 오류는 다시 시도할 만하다", () => {
    for (const s of [429, 500, 502, 503, 504]) expect(isTransientStatus(s)).toBe(true);
  });
  it("키·요청 문제는 다시 해도 소용없다", () => {
    for (const s of [400, 401, 403, 404]) expect(isTransientStatus(s)).toBe(false);
  });
});
