import { describe, expect, it } from "vitest";
import { MAX_HEIGHT, sanitizeBuilding } from "./building";
import { DEMO_BUILDINGS, pickDemo } from "./demoBuildings";

// 작은 상자(꼭짓점 8개, 네모 면 5개)
const box = {
  name: "테스트 상자",
  analysis: { roof: "평평", windows: "없음", wall: "민무늬", size: "작음", colors: "회색", hidden: "뒷면은 같다고 추측" },
  mesh: {
    vertices: [
      [0, 0, 0], [2, 0, 0], [2, 0, 2], [0, 0, 2],
      [0, 1, 0], [2, 1, 0], [2, 1, 2], [0, 1, 2],
    ],
    faces: [
      { v: [0, 1, 5, 4], c: "#ff0000" },
      { v: [1, 2, 6, 5], c: "#00ff00" },
      { v: [2, 3, 7, 6], c: "#0000ff" },
      { v: [3, 0, 4, 7], c: "#ffff00" },
      { v: [4, 5, 6, 7], c: "#ffffff" },
    ],
  },
};

describe("sanitizeBuilding", () => {
  it("네모 면은 삼각형 2개로 나뉜다", () => {
    const r = sanitizeBuilding(box);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.building.mesh.faces).toHaveLength(10);
      expect(r.building.mesh.faces[0].c).toBe("#FF0000");
    }
  });
  it("크기는 가로 1에 맞추고 바닥을 0에 놓는다", () => {
    const r = sanitizeBuilding(box);
    if (!r.ok) throw new Error("ok여야 해요");
    const v = r.building.mesh.vertices;
    expect(Math.max(...v.map((p) => p[0])) - Math.min(...v.map((p) => p[0]))).toBeCloseTo(1, 3);
    expect(Math.min(...v.map((p) => p[1]))).toBe(0);
    expect((Math.max(...v.map((p) => p[0])) + Math.min(...v.map((p) => p[0]))) / 2).toBeCloseTo(0, 3);
  });
  it("모양 비율은 그대로 (높이 1 / 가로 2 → 높이 0.5)", () => {
    const r = sanitizeBuilding(box);
    if (!r.ok) throw new Error("ok여야 해요");
    expect(Math.max(...r.building.mesh.vertices.map((p) => p[1]))).toBeCloseTo(0.5, 3);
  });
  it("너무 높은 건물은 높이를 제한한다", () => {
    const tall = structuredClone(box);
    tall.mesh.vertices = tall.mesh.vertices.map(([x, y, z]) => [x, y * 100, z]);
    const r = sanitizeBuilding(tall);
    if (!r.ok) throw new Error("ok여야 해요");
    expect(Math.max(...r.building.mesh.vertices.map((p) => p[1]))).toBeLessThanOrEqual(MAX_HEIGHT + 1e-6);
  });
  it("없는 꼭짓점·겹친 점이 든 면은 버린다", () => {
    const bad = structuredClone(box);
    bad.mesh.faces.push({ v: [0, 1, 99], c: "#000000" }, { v: [0, 0, 1], c: "#000000" });
    const r = sanitizeBuilding(bad);
    expect(r.ok && r.stats.droppedFaces).toBe(2);
  });
  it("색이 이상하면 회색으로", () => {
    const bad = structuredClone(box);
    bad.mesh.faces[0].c = "red";
    const r = sanitizeBuilding(bad);
    expect(r.ok && r.building.mesh.faces[0].c).toBe("#BDBDBD");
  });
  it("쓸 수 있는 면이 너무 적으면 실패", () => {
    expect(sanitizeBuilding({ mesh: { vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], faces: [{ v: [0, 1, 2], c: "#000000" }] } }).ok).toBe(false);
  });
  it("엉뚱한 입력은 실패하되 오류를 내지 않는다", () => {
    for (const x of [null, "abc", 5, {}, { mesh: {} }, { mesh: { vertices: "a", faces: 1 } }]) {
      expect(sanitizeBuilding(x).ok).toBe(false);
    }
  });
  it("숫자가 아닌 꼭짓점이 섞여도 나머지로 만든다", () => {
    const bad = structuredClone(box) as { mesh: { vertices: unknown[] } };
    bad.mesh.vertices.push(["a", 1, 1], [NaN, 0, 0]);
    expect(sanitizeBuilding(bad).ok).toBe(true);
  });
  it("면 목록이 평평한 면뿐이면(높이 0) 실패", () => {
    const flat = {
      mesh: {
        vertices: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
        faces: Array.from({ length: 6 }, () => ({ v: [0, 1, 2, 3], c: "#000000" })),
      },
    };
    expect(sanitizeBuilding(flat).ok).toBe(false);
  });
  it("이름과 분석 글을 다듬는다", () => {
    const r = sanitizeBuilding({ ...box, name: "  아주 아주 아주 긴 건물 이름입니다  " });
    expect(r.ok && Array.from(r.building.name).length).toBeLessThanOrEqual(12);
  });
});

describe("데모 건물", () => {
  it("6개이고 모두 올바른 건물", () => {
    expect(DEMO_BUILDINGS).toHaveLength(6);
    for (const d of DEMO_BUILDINGS) {
      expect(d.mesh.faces.length).toBeGreaterThanOrEqual(6);
      expect(d.mesh.faces.length).toBeLessThanOrEqual(700);
    }
  });
  it("같은 id면 같은 건물", () => expect(pickDemo("abc")).toBe(pickDemo("abc")));
});

describe("분석(analysis)", () => {
  it("부분별 분석(parts)을 정리해서 보관한다", () => {
    const r = sanitizeBuilding({
      ...box,
      analysis: {
        overview: "검은 판자 카페",
        parts: [
          { part: "창문", face: "앞", position: "오른쪽 40%", size: "15%", shape: "사각", color: "#8899AA" },
          { part: "", face: "앞" }, // 이름 없는 항목은 버린다
          "이상한 값",
        ],
      },
    });
    if (!r.ok) throw new Error("ok여야 해요");
    expect(r.building.analysis.overview).toBe("검은 판자 카페");
    expect(r.building.analysis.parts).toHaveLength(1);
    expect(r.building.analysis.parts[0].part).toBe("창문");
  });
  it("분석이 없어도 빈 칸으로 채운다", () => {
    const r = sanitizeBuilding({ mesh: box.mesh });
    if (!r.ok) throw new Error("ok여야 해요");
    expect(r.building.analysis.parts).toEqual([]);
    expect(r.building.analysis.roof).toBe("");
  });
  it("부분은 40개까지만", () => {
    const parts = Array.from({ length: 60 }, (_, i) => ({ part: `p${i}` }));
    const r = sanitizeBuilding({ ...box, analysis: { parts } });
    expect(r.ok && r.building.analysis.parts.length).toBe(40);
  });
});
