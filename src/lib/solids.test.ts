import { describe, expect, it } from "vitest";
import { sanitizeBuilding } from "./building";
import { MAX_SOLIDS, meshFromSolids } from "./solids";

const rect = (y: number, x0 = 0, x1 = 10, z0 = 0, z1 = 6) => ({
  y,
  points: [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ],
});
const body = { color: "#D9C8A8", rings: [rect(0), rect(5)] };

describe("meshFromSolids: 덩어리", () => {
  it("네모 몸통: 옆면 4 + 뚜껑 4(삼각형)", () => {
    const m = meshFromSolids([body], []);
    expect(m.faces).toHaveLength(8);
    expect(m.solidsUsed).toBe(1);
  });
  it("박공지붕도 같은 규칙: 위 단면을 용마루 선으로 모으면 된다", () => {
    const ridge = {
      y: 8,
      points: [
        [0, 3],
        [10, 3],
        [10, 3],
        [0, 3],
      ],
    };
    const m = meshFromSolids([{ color: "#B5533C", rings: [rect(5), ridge] }], []);
    const r = sanitizeBuilding({ name: "박공", analysis: {}, mesh: { vertices: m.vertices, faces: m.faces } });
    expect(r.ok).toBe(true);
  });
  it("울퉁불퉁한 지붕(단면 여러 개, 점 위치와 높이가 제각각)도 만든다", () => {
    const bumpy = [
      rect(5),
      { y: 5.6, points: [[-0.4, -0.2], [10.3, 0.1], [10.5, 6.2], [0.2, 6.4]] },
      { y: 6.1, points: [[0.5, 0.6], [9.4, 0.3], [9.8, 5.5], [1.0, 5.9]] },
      { y: 5.9, points: [[2, 2], [8, 2.4], [8.2, 4], [2.3, 4.2]] },
    ];
    const m = meshFromSolids([{ color: "#6E7B5A", rings: bumpy }], []);
    expect(m.faces).toHaveLength(4 * 3 + 4);
  });
  it("몸통과 지붕이 이어진 한 덩어리(벽에서 지붕까지 단면이 계속 변한다)", () => {
    const m = meshFromSolids([{ color: "#C97B4A", rings: [rect(0), rect(4), rect(4, -0.5, 10.5, -0.5, 6.5), rect(6, 3, 7, 2, 4)] }], []);
    expect(m.solidsUsed).toBe(1);
  });
  it("둥근 탑(점 8개 원)", () => {
    const circle = (y: number, r: number) => ({ y, points: Array.from({ length: 8 }, (_, i) => [Math.cos((i / 8) * 6.283) * r, Math.sin((i / 8) * 6.283) * r]) });
    const m = meshFromSolids([{ color: "#EEE", rings: [circle(0, 3), circle(6, 2.5)] }], []);
    expect(m.faces).toHaveLength(8 + 8);
  });
  it("단면은 높이 순서가 섞여 있어도 아래에서 위로 정리한다", () => {
    const a = meshFromSolids([{ color: "#111111", rings: [rect(0), rect(5)] }], []);
    const b = meshFromSolids([{ color: "#111111", rings: [rect(5), rect(0)] }], []);
    expect(b.vertices.map((v) => v[1]).sort()).toEqual(a.vertices.map((v) => v[1]).sort());
    expect(b.faces).toHaveLength(a.faces.length);
  });
  it("쓸 수 없는 덩어리는 건너뛴다: 점 개수가 다름, 단면 1개, 숫자 아님", () => {
    const tri = { y: 5, points: [[0, 0], [10, 0], [5, 6]] };
    const m = meshFromSolids(
      [body, { rings: [rect(0), tri] }, { rings: [rect(0)] }, { rings: [rect(0), { y: "a", points: [] }] }, "이상한 값"],
      [],
    );
    expect(m.solidsUsed).toBe(1);
    expect(m.solidsSkipped).toBe(4);
  });
  it("덩어리는 정해진 개수까지만", () => {
    expect(meshFromSolids(Array.from({ length: MAX_SOLIDS + 20 }, () => body), []).solidsUsed).toBe(MAX_SOLIDS);
  });
});

describe("meshFromSolids: 붙은 판", () => {
  const window = (z: number) => ({ color: "#6A8FB0", points: [[2, 2, z], [4, 2, z], [4, 4, z], [2, 4, z]] });
  it("앞면 벽(z=6)에 붙인 창문은 벽보다 앞(바깥)으로 살짝 뜬다", () => {
    const m = meshFromSolids([body], [window(6)]);
    expect(m.quadsUsed).toBe(1);
    const windowZ = m.vertices.slice(-4).map((v) => v[2]);
    expect(Math.min(...windowZ)).toBeGreaterThan(6);
  });
  it("뒷면 벽(z=0)에 붙인 판은 뒤쪽(바깥)으로 뜬다", () => {
    const m = meshFromSolids([body], [window(0)]);
    expect(Math.max(...m.vertices.slice(-4).map((v) => v[2]))).toBeLessThan(0);
  });
  it("점 3개짜리 삼각형 판도 된다", () => {
    expect(meshFromSolids([body], [{ color: "#fff000", points: [[1, 1, 6], [3, 1, 6], [2, 3, 6]] }]).quadsUsed).toBe(1);
  });
  it("한 직선 위의 점이거나 숫자가 아니면 건너뛴다", () => {
    const m = meshFromSolids([body], [{ points: [[0, 0, 6], [1, 0, 6], [2, 0, 6]] }, { points: [[0, 0, "a"], [1, 0, 6], [2, 1, 6]] }, { points: [[0, 0, 6]] }]);
    expect(m.quadsUsed).toBe(0);
  });
  it("전체 결과가 sanitizeBuilding을 통과한다 (집 한 채)", () => {
    const m = meshFromSolids(
      [body, { color: "#7A3B2E", rings: [rect(5, -0.5, 10.5, -0.5, 6.5), { y: 8, points: [[-0.5, 3], [10.5, 3], [10.5, 3], [-0.5, 3]] }] }],
      [window(6), { color: "#3B2A20", points: [[4, 0, 6], [6, 0, 6], [6, 3.5, 6], [4, 3.5, 6]] }],
    );
    const r = sanitizeBuilding({ name: "시험 집", analysis: {}, mesh: { vertices: m.vertices, faces: m.faces } });
    expect(r.ok).toBe(true);
  });
  it("배열이 아니면 빈 결과", () => {
    expect(meshFromSolids(undefined, undefined).faces).toEqual([]);
  });

  it("depth를 주면 두께가 생긴다 (앞면 1 + 옆면 4)", () => {
    const flat = meshFromSolids([body], [window(6)]);
    const thick = meshFromSolids([body], [{ ...window(6), depth: 0.5 }]);
    expect(thick.faces.length - flat.faces.length).toBe(4);
    expect(Math.max(...thick.vertices.map((v) => v[2]))).toBeGreaterThan(6.4);
  });
  it("frameColor를 주면 창틀(테두리 4개)이 생기고, cross를 켜면 창살 2개가 더 생긴다", () => {
    const plain = meshFromSolids([body], [window(6)]).faces.length;
    const framed = meshFromSolids([body], [{ ...window(6), frameColor: "#3B2A20" }]).faces.length;
    const crossed = meshFromSolids([body], [{ ...window(6), frameColor: "#3B2A20", cross: true }]).faces.length;
    expect(framed - plain).toBe(4 * 5);
    expect(crossed - framed).toBe(2 * 5);
  });
  it("창틀·두께 값이 이상해도 안전한 범위로 맞춘다", () => {
    const m = meshFromSolids([body], [{ ...window(6), depth: 9999, frameColor: "#000000", frameWidth: -5, frameDepth: 1e9 }]);
    expect(Math.max(...m.vertices.map((v) => v[2]))).toBeLessThan(6 + 3 + 0.1);
  });

  it("endColor: 위 단면이 모여 생긴 삼각형 옆면(박공면)만 따로 칠한다", () => {
    const ridge = { y: 8, points: [[0, 3], [10, 3], [10, 3], [0, 3]] };
    const m = meshFromSolids([{ color: "#B5533C", endColor: "#D9C8A8", rings: [rect(5), ridge] }], []);
    const ends = m.faces.filter((f) => f.c === "#D9C8A8");
    expect(ends).toHaveLength(2); // 양쪽 박공면
    expect(m.faces.filter((f) => f.c === "#B5533C").length).toBeGreaterThanOrEqual(2); // 경사면
  });
});

describe("meshFromSolids: 판을 벽에 자동으로 붙이기", () => {
  const rect = (y: number, x0: number, x1: number, z0: number, z1: number) => ({ y, points: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] });
  const rear = { color: "#222222", rings: [rect(0, 0, 6, 0, 6), rect(6, 0, 6, 0, 6)] }; // 뒤쪽 높은 몸채 (앞면 z=6)
  const front = { color: "#222222", rings: [rect(0, 6, 11, 1, 9), rect(3, 6, 11, 1, 9)] }; // 앞으로 나온 낮은 부분 (앞면 z=9)
  const sign = (z: number, y0: number, y1: number, x0 = 7, x1 = 10) => ({ color: "#B9784F", depth: 0.3, points: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]] });
  const zs = (m: ReturnType<typeof meshFromSolids>) => m.vertices.slice(-8).map((v) => v[2]);
  const ys = (m: ReturnType<typeof meshFromSolids>) => m.vertices.slice(-8).map((v) => v[1]);

  it("벽에서 떨어져 떠 있는 판은 벽 면으로 붙는다 (z가 2만큼 어긋나도)", () => {
    const m = meshFromSolids([rear, front], [sign(7.0, 1, 2)]); // 실제 벽은 z=9인데 7로 씀
    expect(Math.min(...zs(m))).toBeGreaterThan(9 - 0.01);
  });
  it("벽 윗선 위로 삐져나온 판(공중에 뜬 간판)은 벽 안쪽으로 내려온다", () => {
    const m = meshFromSolids([rear, front], [sign(9, 2.6, 3.6)]); // 낮은 부분 높이는 3
    expect(Math.max(...ys(m))).toBeLessThanOrEqual(3);
  });
  it("벽 옆 가장자리 밖으로 나간 판은 벽 안으로 밀어 넣는다", () => {
    const m = meshFromSolids([rear, front], [sign(9, 1, 2, 9.5, 12.5)]); // 낮은 부분은 x 6~11
    expect(Math.max(...m.vertices.slice(-8).map((v) => v[0]))).toBeLessThanOrEqual(11);
  });
  it("가까운 쪽 벽을 고른다: z=6 근처 판은 몸채에, z=9 근처 판은 앞쪽 덩어리에", () => {
    const a = meshFromSolids([rear, front], [sign(6, 1, 2, 1, 4)]);
    const b = meshFromSolids([rear, front], [sign(9, 1, 2)]);
    expect(Math.min(...zs(a))).toBeGreaterThan(5.99);
    expect(Math.max(...zs(a))).toBeLessThan(6.6);
    expect(Math.min(...zs(b))).toBeGreaterThan(8.99);
  });
  it("너무 멀리 떠 있으면(6 넘게) 붙이지 않고 그대로 둔다", () => {
    const m = meshFromSolids([rear], [sign(30, 1, 2, 1, 4)]);
    expect(Math.min(...zs(m))).toBeGreaterThan(29);
  });
});
