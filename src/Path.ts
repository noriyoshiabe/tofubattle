import { Vector3, Vector2 } from "./Matrix";

export class Path3D {
  points: Vector3[];
  smooth: boolean;

  constructor(points: number[][], option: { smooth: boolean} = { smooth: false }) {
    this.points = points.map((p) => new Vector3(p as [number, number, number]));
    this.smooth = option.smooth;
  }
}

export class Path2D {
  points: Vector2[];
  smooth: boolean;

  constructor(points: number[][], option: { smooth: boolean} = { smooth: false }) {
    this.points = points.map((p) => new Vector2(p as [number, number]));
    this.smooth = option.smooth;
  }

  toSVGPath() {
    const lineOp = this.smooth ? "T" : "L";

    return this.points.map((p, i) => {
      if (i == 0) {
        return ["M", p.x, p.y];
      } else if (i == this.points.length - 1) {
        return [lineOp, p.x, p.y, "Z"];
      } else {
        return [lineOp, p.x, p.y];
      }
    }).flat().join(" ");
  }
}
