// 미리 만들어 둔 데모 건물 6개. 키가 없거나 공개 체험판, 또는 AI가 실패했을 때 대신 보여 준다.
// (실제 AI 건물과 같은 "좌표" 형식이라 같은 3D 화면에서 그려진다.)

import { sanitizeBuilding, type Building } from "./building";
import { Shape } from "./shapes";

function make(name: string, analysis: string, build: (s: Shape) => void): Building {
  const s = new Shape();
  build(s);
  const result = sanitizeBuilding({
    name,
    analysis: { overview: "미리 만든 데모 건물", dimensions: "데모", layout: "데모", roof: analysis, walls: "데모", hidden: "데모", parts: [] },
    mesh: { vertices: s.vertices, faces: s.faces },
  });
  if (!result.ok) throw new Error(`데모 건물 "${name}" 이 올바르지 않아요: ${result.reason}`);
  return result.building;
}

export const DEMO_BUILDINGS: Building[] = [
  make("돌담 집", "박공지붕", (s) => {
    s.box(-0.5, 0, -0.35, 0.5, 0.5, 0.35, "#E8C9A0");
    s.gable(-0.55, -0.4, 0.55, 0.4, 0.5, 0.35, "#B5533C");
    s.panel(-0.1, 0, 0.1, 0.32, 0.35, "#6B4A2F");
    s.panel(-0.4, 0.2, -0.22, 0.38, 0.35, "#5B7C99");
    s.panel(0.22, 0.2, 0.4, 0.38, 0.35, "#5B7C99");
    s.box(0.25, 0.5, -0.2, 0.35, 0.75, -0.1, "#8C8C8C");
  }),
  make("바다 카페", "모임지붕", (s) => {
    s.box(-0.5, 0, -0.5, 0.5, 0.45, 0.5, "#F4B6A6");
    s.box(-0.45, 0.45, -0.45, 0.45, 0.8, 0.45, "#F7D6C9");
    s.pyramid(-0.55, -0.55, 0.55, 0.55, 0.8, 0.35, "#4F8FA8");
    s.panel(-0.45, 0.1, -0.15, 0.38, 0.5, "#6EC3E0");
    s.panel(0.15, 0.1, 0.45, 0.38, 0.5, "#6EC3E0");
    s.panel(-0.12, 0, 0.12, 0.3, 0.5, "#7A4E2D");
    s.box(-0.5, 0.42, 0.5, 0.5, 0.47, 0.7, "#E85D75");
  }),
  make("오일장 가게", "평지붕과 간판", (s) => {
    s.box(-0.55, 0, -0.35, 0.55, 0.5, 0.35, "#9CC5E8");
    s.box(-0.6, 0.5, -0.4, 0.6, 0.56, 0.4, "#6C7A89");
    s.box(-0.35, 0.56, 0.2, 0.35, 0.8, 0.26, "#F2C94C");
    s.panel(-0.45, 0.05, -0.05, 0.35, 0.35, "#FFF3C4");
    s.panel(0.1, 0, 0.4, 0.3, 0.35, "#6B4A2F");
    s.box(-0.5, 0.36, 0.35, 0.5, 0.4, 0.55, "#E87A5D");
  }),
  make("전망 타워", "돔 지붕", (s) => {
    s.cylinder(0, 0, 0.42, 0.32, 0, 0.9, "#C7B8E8");
    s.cylinder(0, 0, 0.4, 0.4, 0.9, 1.05, "#8E7CC3");
    s.dome(0, 0, 0.38, 1.05, "#F2994A");
    s.box(-0.1, 0, 0.3, 0.1, 0.25, 0.4, "#5B4636");
  }),
  make("귤 창고", "높은 박공지붕", (s) => {
    s.box(-0.5, 0, -0.4, 0.5, 0.7, 0.4, "#D98A6C");
    s.gable(-0.55, -0.45, 0.55, 0.45, 0.7, 0.4, "#7A4B3A");
    s.panel(-0.25, 0, 0.25, 0.5, 0.4, "#8C5A3C");
    s.panel(-0.08, 0.55, 0.08, 0.68, 0.4, "#F2C94C");
    s.box(0.6, 0, 0, 0.8, 0.25, 0.2, "#F2994A");
  }),
  make("등대", "원뿔형 몸통과 돔", (s) => {
    s.cylinder(0, 0, 0.4, 0.28, 0, 0.5, "#F2F2EC");
    s.cylinder(0, 0, 0.28, 0.22, 0.5, 0.95, "#E8553E");
    s.cylinder(0, 0, 0.22, 0.22, 0.95, 1.15, "#F2F2EC");
    s.cylinder(0, 0, 0.3, 0.3, 1.15, 1.22, "#3C4A57");
    s.dome(0, 0, 0.2, 1.22, "#F2C94C");
  }),
];

/** 같은 글자(id)면 늘 같은 데모 건물이 나오게 고른다 */
export function pickDemo(seed: string): Building {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return DEMO_BUILDINGS[h % DEMO_BUILDINGS.length];
}
