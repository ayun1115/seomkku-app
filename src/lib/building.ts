// 건물 "설계도" = 사진을 분석한 글(analysis) + 3D 모양 좌표(mesh).
// 미리 만든 도형을 고르는 방식이 아니다. AI가 꼭짓점 좌표와 면(+색)을 직접 쓰고,
// 앱은 그 숫자가 안전한지 "검사"하고 크기·위치를 "맞추기만" 한다.

export type Vec3 = [number, number, number];
export type Tri = { v: [number, number, number]; c: string }; // 삼각형(꼭짓점 번호 3개) + 색 "#RRGGBB"
export type Mesh = { vertices: Vec3[]; faces: Tri[] };

/** 사진 속 눈에 띄는 부분 하나 (창문, 문, 간판, 차양, 굴뚝 …) */
export type Part = {
  part: string; // 무엇인지
  face: string; // 어느 면에 있는지 (앞/왼쪽/오른쪽/뒤/지붕)
  position: string; // 위치 (예: 앞면 왼쪽에서 30%, 바닥에서 40% 높이)
  size: string; // 크기 (벽 폭 대비 %)
  shape: string; // 모양
  color: string; // 색
};

export type Analysis = {
  overview: string; // 건물 종류와 전체 인상
  dimensions: string; // 가로:깊이:높이 비율, 층수
  layout: string; // 위에서 본 배치: 덩어리별 앞뒤 위치(튀어나옴·들어감), 높이 차이
  roof: string; // 지붕 모양·경사·처마·색
  walls: string; // 면별 벽 재질·무늬·색
  hidden: string; // 사진에 안 보여서 추측한 부분
  parts: Part[]; // 부분별 자세한 분석
};

export type Building = { name: string; analysis: Analysis; mesh: Mesh };
export type StoredBuilding = Building & { source: "gemini" | "demo" };
export type PendingBuilding = { status: "pending" };

// 한계값 (로우폴리 유지 + 서버·화면 보호)
export const MAX_VERTICES = 3000;
export const MAX_TRIANGLES = 3000;
export const MIN_TRIANGLES = 6;
export const NAME_MAX = 12;
const COORD_LIMIT = 1000;
const FALLBACK_COLOR = "#BDBDBD";
export const MAX_HEIGHT = 2.2; // 정규화 뒤 가로(긴 쪽)=1일 때 허용하는 최대 높이

const ANALYSIS_TEXT_KEYS = ["overview", "dimensions", "layout", "roof", "walls", "hidden"] as const;
const PART_KEYS = ["part", "face", "position", "size", "shape", "color"] as const;
const MAX_PARTS = 40;

export type SanitizeStats = { vertices: number; triangles: number; droppedFaces: number; truncated: boolean };
export type SanitizeResult =
  | { ok: true; building: Building; stats: SanitizeStats }
  | { ok: false; reason: string };

function text(value: unknown, max: number): string {
  return typeof value === "string" ? Array.from(value.trim().replace(/\s+/g, " ")).slice(0, max).join("") : "";
}

function toColor(value: unknown): string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim().toUpperCase() : FALLBACK_COLOR;
}

/**
 * AI가 준 값(무엇이든)을 검사해서 안전한 건물로 바꾼다.
 * - 네모 면(꼭짓점 4개)은 삼각형 2개로 나눈다.
 * - 없는 꼭짓점 번호·겹친 점·엉뚱한 숫자가 든 면은 버린다.
 * - 크기는 가로 1칸에 맞추고, 바닥을 y=0에, 가운데를 x·z=0에 놓는다.
 * 쓸 수 있는 면이 너무 적으면 ok:false (호출한 쪽에서 데모로 대신한다).
 */
export function sanitizeBuilding(input: unknown): SanitizeResult {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const mesh = (typeof raw.mesh === "object" && raw.mesh !== null ? raw.mesh : raw) as Record<string, unknown>;

  const rawVertices = Array.isArray(mesh.vertices) ? mesh.vertices : [];
  const rawFaces = Array.isArray(mesh.faces) ? mesh.faces : [];
  if (rawVertices.length === 0 || rawFaces.length === 0) return { ok: false, reason: "no_mesh" };

  // 1) 꼭짓점: 숫자 3개짜리만. 나쁜 점은 자리를 지키되(번호 유지) "사용 불가"로 표시
  const truncated = rawVertices.length > MAX_VERTICES;
  const vertices: (Vec3 | null)[] = rawVertices.slice(0, MAX_VERTICES).map((p) => {
    if (!Array.isArray(p) || p.length < 3) return null;
    const [x, y, z] = [Number(p[0]), Number(p[1]), Number(p[2])];
    return [x, y, z].every((n) => Number.isFinite(n) && Math.abs(n) <= COORD_LIMIT) ? [x, y, z] : null;
  });

  // 2) 면 → 삼각형
  const tris: Tri[] = [];
  let dropped = 0;
  const valid = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < vertices.length && vertices[i as number] !== null;
  for (const face of rawFaces) {
    const f = face as { v?: unknown; c?: unknown } | unknown[];
    const idx = Array.isArray(f) ? f : Array.isArray(f?.v) ? f.v : null;
    const color = toColor(Array.isArray(f) ? undefined : f?.c);
    if (!idx || (idx.length !== 3 && idx.length !== 4) || !idx.every(valid) || new Set(idx).size !== idx.length) {
      dropped++;
      continue;
    }
    const [a, b, c, d] = idx as number[];
    tris.push({ v: [a, b, c], c: color });
    if (d !== undefined) tris.push({ v: [a, c, d], c: color });
  }
  const finalTris = tris.slice(0, MAX_TRIANGLES);
  if (finalTris.length < MIN_TRIANGLES) return { ok: false, reason: "too_few_faces" };

  // 3) 실제로 쓰는 꼭짓점만 모으고 번호를 새로 붙인다
  const remap = new Map<number, number>();
  const used: Vec3[] = [];
  const outTris: Tri[] = finalTris.map((t) => ({
    c: t.c,
    v: t.v.map((old) => {
      if (!remap.has(old)) {
        remap.set(old, used.length);
        used.push(vertices[old] as Vec3);
      }
      return remap.get(old) as number;
    }) as [number, number, number],
  }));

  // 4) 크기·위치 맞추기 (모양은 바꾸지 않는다)
  const xs = used.map((p) => p[0]);
  const ys = used.map((p) => p[1]);
  const zs = used.map((p) => p[2]);
  const [minX, maxX, minY, maxY, minZ, maxZ] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), Math.min(...zs), Math.max(...zs)];
  const footprint = Math.max(maxX - minX, maxZ - minZ);
  const height = maxY - minY;
  if (!(footprint > 1e-6) || !(height > 1e-6)) return { ok: false, reason: "flat_mesh" };
  let scale = 1 / footprint;
  if (height * scale > MAX_HEIGHT) scale = MAX_HEIGHT / height;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const r = (n: number) => Math.round(n * 1e4) / 1e4;
  const normalized: Vec3[] = used.map(([x, y, z]) => [r((x - cx) * scale), r((y - minY) * scale), r((z - cz) * scale)]);

  // 5) 이름·분석 글
  const a = (typeof raw.analysis === "object" && raw.analysis !== null ? raw.analysis : {}) as Record<string, unknown>;
  const rawParts = Array.isArray(a.parts) ? a.parts : [];
  const parts = rawParts.slice(0, MAX_PARTS).map((p) => {
    const o = (typeof p === "object" && p !== null ? p : {}) as Record<string, unknown>;
    return Object.fromEntries(PART_KEYS.map((k) => [k, text(o[k], 80)])) as Part;
  }).filter((p) => p.part);
  const analysis = {
    ...(Object.fromEntries(ANALYSIS_TEXT_KEYS.map((k) => [k, text(a[k], 240)])) as Omit<Analysis, "parts">),
    parts,
  } as Analysis;
  const name = text(raw.name, NAME_MAX) || "제주 건물";

  return {
    ok: true,
    building: { name, analysis, mesh: { vertices: normalized, faces: outTris } },
    stats: { vertices: normalized.length, triangles: outTris.length, droppedFaces: dropped, truncated },
  };
}

export function isPending(value: unknown): boolean {
  return typeof value === "object" && value !== null && (value as { status?: unknown }).status === "pending";
}

/** 저장된 JSON이 화면에 그릴 수 있는 건물인지 (아주 가벼운 확인) */
export function isStoredBuilding(value: unknown): value is StoredBuilding {
  const v = value as StoredBuilding | null;
  return !!v && typeof v === "object" && Array.isArray(v.mesh?.vertices) && Array.isArray(v.mesh?.faces) && typeof v.name === "string";
}
