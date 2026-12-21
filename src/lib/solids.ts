// AI가 쓴 "덩어리(solids)"와 "붙은 판(quads)"을 3D 점·면으로 바꾸는 도구.
//
// 정해진 도형(상자, 박공지붕 …)을 쓰지 않는다. 대신 모든 덩어리를 같은 방식으로 표현한다:
//   덩어리 = 아래에서 위로 쌓은 "단면(ring)" 여러 개. 단면 = 그 높이에서 위에서 내려다본 윤곽 점들 [x, z].
//   같은 번호의 점끼리 위아래로 이어지고, 맨 위는 뚜껑으로 닫힌다.
// 그래서 네모 몸통, 박공·모임·평지붕, 울퉁불퉁한 지붕, 몸통과 이어진 지붕, 둥근 탑이 모두 같은 규칙으로 나온다.
//   (예: 박공지붕 = 아래 단면 네 점 → 위 단면은 네 점을 용마루 선으로 모은 것. 이때 생기는 삼각형 옆면(박공면)은 endColor로 따로 칠할 수 있다)
// 창문·문·간판처럼 벽에 붙은 판(quads)은 모서리 점 3~4개로 쓰고, 앱이 벽에서 살짝 띄워 준다.
//   depth를 주면 두께가 생겨 튀어나오고(간판, 차양, 계단, 벽 판자), frameColor를 주면 창틀·문틀이 생기며,
//   cross를 켜면 창살(십자)이 생긴다.

import type { Vec3 } from "./building";

export type RawFace = { v: number[]; c: string };

export const MAX_SOLIDS = 80;
export const MAX_RINGS = 12;
export const MIN_POINTS = 3;
export const MAX_POINTS = 16;
export const MAX_QUADS = 120;
const QUAD_LIFT = 0.04; // 판을 벽에서 띄우는 거리 (본채 폭 10 기준)

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= 1000 ? v : null);
const color = (v: unknown, fallback = "#BDBDBD") => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim() : fallback);
const obj = (v: unknown) => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});

type Ring = { y: number; points: [number, number][] };

function readRing(raw: unknown): Ring | null {
  const o = obj(raw);
  const y = num(o.y);
  if (y === null || !Array.isArray(o.points)) return null;
  const points: [number, number][] = [];
  for (const p of o.points) {
    const x = Array.isArray(p) ? num(p[0]) : null;
    const z = Array.isArray(p) ? num(p[1]) : null;
    if (x === null || z === null) return null;
    points.push([x, z]);
  }
  if (points.length < MIN_POINTS || points.length > MAX_POINTS) return null;
  return { y, points };
}

type Wall = { ax: number; az: number; eu: [number, number]; len: number; n: [number, number]; y0: number; y1: number };
const SNAP_MAX = 6; // 이보다 멀리 떠 있는 판은 붙이지 않고 그대로 둔다 (본채 폭 10 기준)
const EDGE_MARGIN = 0.06;

export type SolidsResult = {
  vertices: Vec3[];
  faces: RawFace[];
  solidsUsed: number;
  solidsSkipped: number;
  quadsUsed: number;
};

export function meshFromSolids(rawSolids: unknown, rawQuads: unknown): SolidsResult {
  const vertices: Vec3[] = [];
  const faces: RawFace[] = [];
  const p = (x: number, y: number, z: number) => vertices.push([x, y, z]) - 1;

  const walls: Wall[] = [];
  const solids = Array.isArray(rawSolids) ? rawSolids.slice(0, MAX_SOLIDS) : [];
  let solidsUsed = 0;
  for (const item of solids) {
    const o = obj(item);
    const rings = (Array.isArray(o.rings) ? o.rings.slice(0, MAX_RINGS) : []).map(readRing);
    // 단면 중 하나라도 잘못됐거나, 점 개수가 서로 다르면 이 덩어리는 쓰지 않는다
    if (rings.length < 2 || rings.some((r) => r === null)) continue;
    const valid = (rings as Ring[]).slice().sort((a, b) => a.y - b.y); // 아래→위 (같은 높이면 쓴 순서 유지)
    const n = valid[0].points.length;
    if (valid.some((r) => r.points.length !== n)) continue;

    const side = color(o.color);
    const top = color(o.topColor, side);
    const end = color(o.endColor, side); // 위 단면의 점이 겹쳐 삼각형이 된 옆면(박공면 등)의 색
    const idx = valid.map((r) => r.points.map(([x, z]) => p(x, r.y, z)));
    for (let r = 0; r < idx.length - 1; r++) {
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        const a = valid[r + 1].points[j];
        const b = valid[r + 1].points[k];
        const collapsed = Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6; // 위쪽 두 점이 한 점으로 모임
        faces.push({ v: [idx[r][j], idx[r][k], idx[r + 1][k], idx[r + 1][j]], c: collapsed ? end : side });
      }
    }
    const last = valid[valid.length - 1];
    const cx = last.points.reduce((s, q) => s + q[0], 0) / n;
    const cz = last.points.reduce((s, q) => s + q[1], 0) / n;
    const center = p(cx, last.y, cz);
    const ring = idx[idx.length - 1];
    for (let j = 0; j < n; j++) faces.push({ v: [ring[j], ring[(j + 1) % n], center], c: top });
    // 판을 붙일 수 있는 세로 벽 목록 (바닥 선분 A→B, 길이, 바깥 방향, 높이 범위)
    const scx = valid[0].points.reduce((a2, q) => a2 + q[0], 0) / n;
    const scz = valid[0].points.reduce((a2, q) => a2 + q[1], 0) / n;
    for (let r = 0; r < valid.length - 1; r++) {
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        const [ax, az] = valid[r].points[j];
        const [bx, bz] = valid[r].points[k];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 1e-6) continue;
        const eu: [number, number] = [(bx - ax) / len, (bz - az) / len];
        let nx = eu[1];
        let nz = -eu[0];
        if (nx * ((ax + bx) / 2 - scx) + nz * ((az + bz) / 2 - scz) < 0) [nx, nz] = [-nx, -nz];
        const [dx, dz] = valid[r + 1].points[j];
        const [cx2, cz2] = valid[r + 1].points[k];
        const height = Math.abs(valid[r + 1].y - valid[r].y);
        // 지붕 경사면처럼 많이 기울어진 면은 벽이 아니다 (면에서 벗어난 정도가 높이의 30%를 넘으면 제외)
        const lean = Math.max(Math.abs((dx - ax) * nx + (dz - az) * nz), Math.abs((cx2 - bx) * nx + (cz2 - bz) * nz));
        if (height < 1e-6 || lean > 0.3 * height) continue;
        walls.push({ ax, az, eu, len, n: [nx, nz], y0: Math.min(valid[r].y, valid[r + 1].y), y1: Math.max(valid[r].y, valid[r + 1].y) });
      }
    }
    solidsUsed++;
  }

  // 건물 중심(위에서 본 위치): 판이 "바깥쪽"으로 떠야 하는 방향을 정하는 기준
  const cxAll = vertices.length ? vertices.reduce((s, v) => s + v[0], 0) / vertices.length : 0;
  const czAll = vertices.length ? vertices.reduce((s, v) => s + v[2], 0) / vertices.length : 0;

  const quads = Array.isArray(rawQuads) ? rawQuads.slice(0, MAX_QUADS) : [];
  let quadsUsed = 0;

  type V = [number, number, number];
  const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
  const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const unit = (a: V): V => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  const mid = (a: V, b: V): V => mul(add(a, b), 0.5);
  const poly = (pts: V[], c: string) => faces.push({ v: pts.map((q) => p(q[0], q[1], q[2])), c });
  // 두께 있는 판: 앞면 + 옆면 4개 (뒷면은 벽 속이라 없음)
  const slab = (base: V[], n: V, depth: number, front: string, sideC: string) => {
    const t = base.map((b) => add(b, mul(n, depth)));
    poly(t, front);
    for (let i = 0; i < base.length; i++) {
      const j = (i + 1) % base.length;
      poly([base[i], base[j], t[j], t[i]], sideC);
    }
  };
  const clamp = (v: unknown, lo: number, hi: number, d: number) => {
    const n = num(v);
    return n === null ? d : Math.min(hi, Math.max(lo, n));
  };

  for (const item of quads) {
    const o = obj(item);
    if (!Array.isArray(o.points) || o.points.length < 3 || o.points.length > 4) continue;
    const pts: V[] = [];
    for (const q of o.points) {
      const x = Array.isArray(q) ? num(q[0]) : null;
      const y = Array.isArray(q) ? num(q[1]) : null;
      const z = Array.isArray(q) ? num(q[2]) : null;
      if (x === null || y === null || z === null) break;
      pts.push([x, y, z]);
    }
    if (pts.length !== o.points.length) continue;
    // 면의 방향(법선) 계산
    let nrm = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    if (Math.hypot(...cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))) < 1e-6) continue;
    const mx = pts.reduce((s2, q) => s2 + q[0], 0) / pts.length;
    const mz = pts.reduce((s2, q) => s2 + q[2], 0) / pts.length;
    const outward = nrm[0] * (mx - cxAll) + nrm[2] * (mz - czAll);
    const flip = Math.hypot(nrm[0], nrm[2]) > 0.2 ? outward < 0 : nrm[1] < 0; // 세로 판은 건물 바깥쪽, 가로 판은 위쪽
    if (flip) nrm = mul(nrm, -1);
    // 가장 가까운 세로 벽에 붙인다: 벽 면 위로 옮기고, 벽 가장자리 밖으로 삐져나오면 안쪽으로 밀어 넣는다
    const hn = Math.hypot(nrm[0], nrm[2]);
    if (hn > 0.5) {
      const qn: [number, number] = [nrm[0] / hn, nrm[2] / hn];
      const mq: V = [mx, pts.reduce((s2, q) => s2 + q[1], 0) / pts.length, mz];
      let best: Wall | null = null;
      let bestCost = SNAP_MAX;
      for (const w of walls) {
        if (Math.abs(qn[0] * w.n[0] + qn[1] * w.n[1]) < 0.85) continue; // 방향이 다른 벽은 제외
        const dist = (mq[0] - w.ax) * w.n[0] + (mq[2] - w.az) * w.n[1];
        const sPos = (mq[0] - w.ax) * w.eu[0] + (mq[2] - w.az) * w.eu[1];
        const outS = Math.max(0, -sPos, sPos - w.len);
        const outY = Math.max(0, w.y0 - mq[1], mq[1] - w.y1);
        const cost = Math.abs(dist) + outS + outY;
        if (cost < bestCost) {
          best = w;
          bestCost = cost;
        }
      }
      if (best) {
        const w = best;
        // 벽 면 위로 투영
        const local = pts.map((q) => ({ s: (q[0] - w.ax) * w.eu[0] + (q[2] - w.az) * w.eu[1], y: q[1] }));
        const fit = (vals: number[], lo: number, hi: number) => {
          const mn = Math.min(...vals);
          const mxv = Math.max(...vals);
          if (mxv - mn <= hi - lo) {
            const shift = mn < lo ? lo - mn : mxv > hi ? hi - mxv : 0; // 통째로 밀어 넣기
            return vals.map((v) => v + shift);
          }
          return vals.map((v) => Math.min(hi, Math.max(lo, v))); // 벽보다 크면 벽 안으로 잘라 맞추기
        };
        const sFit = fit(local.map((l) => l.s), EDGE_MARGIN, w.len - EDGE_MARGIN);
        const yFit = fit(local.map((l) => l.y), w.y0 + EDGE_MARGIN, w.y1 - EDGE_MARGIN);
        for (let i = 0; i < pts.length; i++) {
          pts[i] = [w.ax + w.eu[0] * sFit[i], yFit[i], w.az + w.eu[1] * sFit[i]];
        }
        nrm = [w.n[0], 0, w.n[1]];
      }
    }
    const base = pts.map((q) => add(q, mul(nrm, QUAD_LIFT)));

    const c = color(o.color);
    const depth = clamp(o.depth, 0, 3, 0);
    if (depth > 0) slab(base, nrm, depth, c, color(o.sideColor, c));
    else poly(base, c);

    // 창틀·문틀: 사각형 판 둘레에 두께 있는 테두리를 붙인다
    if (base.length === 4 && typeof o.frameColor === "string") {
      const fc = color(o.frameColor);
      const w = clamp(o.frameWidth, 0.05, 1.5, 0.25);
      const fd = clamp(o.frameDepth, 0.05, 1, 0.2);
      const u = unit(sub(base[1], base[0]));
      const v = unit(sub(base[3], base[0]));
      const [b0, b1, b2, b3] = base;
      const uw = mul(u, w);
      const vw = mul(v, w);
      slab([sub(sub(b0, uw), vw), sub(add(b1, uw), vw), add(b1, uw), sub(b0, uw)], nrm, fd, fc, fc); // 아래
      slab([sub(b3, uw), add(b2, uw), add(add(b2, uw), vw), add(sub(b3, uw), vw)], nrm, fd, fc, fc); // 위
      slab([sub(b0, uw), b0, b3, sub(b3, uw)], nrm, fd, fc, fc); // 왼쪽
      slab([b1, add(b1, uw), add(b2, uw), b2], nrm, fd, fc, fc); // 오른쪽
      if (o.cross === true) {
        const hw = w * 0.25;
        const bm = mid(b0, b1);
        const tm = mid(b3, b2);
        const lm = mid(b0, b3);
        const rm = mid(b1, b2);
        slab([sub(bm, mul(u, hw)), add(bm, mul(u, hw)), add(tm, mul(u, hw)), sub(tm, mul(u, hw))], nrm, fd * 0.7, fc, fc);
        slab([sub(lm, mul(v, hw)), sub(rm, mul(v, hw)), add(rm, mul(v, hw)), add(lm, mul(v, hw))], nrm, fd * 0.7, fc, fc);
      }
    }
    quadsUsed++;
  }

  return { vertices, faces, solidsUsed, solidsSkipped: solids.length - solidsUsed, quadsUsed };
}

function cross(a: [number, number, number], b: [number, number, number]): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
