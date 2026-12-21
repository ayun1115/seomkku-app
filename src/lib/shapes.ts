// 미리 만든 데모 건물(demoBuildings.ts)을 만들 때만 쓰는 도구. AI 건물과는 상관없다.

import type { Vec3 } from "./building";

export type RawFace = { v: number[]; c: string };

export class Shape {
  vertices: Vec3[] = [];
  faces: RawFace[] = [];

  private p(x: number, y: number, z: number): number {
    this.vertices.push([x, y, z]);
    return this.vertices.length - 1;
  }

  /** 상자 (바닥면 없음) */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, wall: string, top = wall) {
    const [a, b, c, d] = [this.p(x0, y0, z0), this.p(x1, y0, z0), this.p(x1, y0, z1), this.p(x0, y0, z1)];
    const [e, f, g, h] = [this.p(x0, y1, z0), this.p(x1, y1, z0), this.p(x1, y1, z1), this.p(x0, y1, z1)];
    this.faces.push(
      { v: [a, b, f, e], c: wall },
      { v: [b, c, g, f], c: wall },
      { v: [c, d, h, g], c: wall },
      { v: [d, a, e, h], c: wall },
      { v: [e, f, g, h], c: top },
    );
  }

  /** 박공지붕: 용마루가 x 방향 */
  gable(x0: number, z0: number, x1: number, z1: number, y: number, h: number, color: string) {
    const zm = (z0 + z1) / 2;
    const [a, b, c, d] = [this.p(x0, y, z0), this.p(x1, y, z0), this.p(x1, y, z1), this.p(x0, y, z1)];
    const [r0, r1] = [this.p(x0, y + h, zm), this.p(x1, y + h, zm)];
    this.faces.push(
      { v: [a, b, r1, r0], c: color },
      { v: [d, c, r1, r0], c: color },
      { v: [a, d, r0], c: color },
      { v: [b, c, r1], c: color },
    );
  }

  /** 모임지붕(사각뿔) */
  pyramid(x0: number, z0: number, x1: number, z1: number, y: number, h: number, color: string) {
    const [a, b, c, d] = [this.p(x0, y, z0), this.p(x1, y, z0), this.p(x1, y, z1), this.p(x0, y, z1)];
    const t = this.p((x0 + x1) / 2, y + h, (z0 + z1) / 2);
    this.faces.push({ v: [a, b, t], c: color }, { v: [b, c, t], c: color }, { v: [c, d, t], c: color }, { v: [d, a, t], c: color });
  }

  /** 원기둥 (위쪽 뚜껑 포함) */
  cylinder(cx: number, cz: number, rBottom: number, rTop: number, y0: number, y1: number, color: string, topColor = color, n = 8) {
    const bottom: number[] = [];
    const top: number[] = [];
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      bottom.push(this.p(cx + Math.cos(ang) * rBottom, y0, cz + Math.sin(ang) * rBottom));
      top.push(this.p(cx + Math.cos(ang) * rTop, y1, cz + Math.sin(ang) * rTop));
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.faces.push({ v: [bottom[i], bottom[j], top[j], top[i]], c: color });
    }
    const center = this.p(cx, y1, cz);
    for (let i = 0; i < n; i++) this.faces.push({ v: [top[i], top[(i + 1) % n], center], c: topColor });
  }

  /** 반구 지붕 */
  dome(cx: number, cz: number, r: number, y: number, color: string, n = 8) {
    const rings = [0, 0.72, 1].map((t) => [r * Math.cos((t * Math.PI) / 2 * 0.95), y + r * Math.sin((t * Math.PI) / 2)]);
    const idx = rings.map(([rr, yy]) => {
      const ring: number[] = [];
      for (let i = 0; i < n; i++) ring.push(this.p(cx + Math.cos((i / n) * Math.PI * 2) * rr, yy, cz + Math.sin((i / n) * Math.PI * 2) * rr));
      return ring;
    });
    for (let k = 0; k < idx.length - 1; k++) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        this.faces.push({ v: [idx[k][i], idx[k][j], idx[k + 1][j], idx[k + 1][i]], c: color });
      }
    }
  }

  /** 앞면(z=zFront)에 붙는 창문/문 같은 얇은 상자 */
  panel(x0: number, y0: number, x1: number, y1: number, zFront: number, color: string, depth = 0.02) {
    this.box(x0, y0, zFront, x1, y1, zFront + depth, color);
  }
}
