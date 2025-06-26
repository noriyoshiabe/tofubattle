import { Vector3, Vector2 } from "./Matrix";

export class Path3D {
  points: Vector3[];

  constructor(points: number[][]) {
    this.points = points.map((p) => new Vector3(p as [number, number, number]));
  }
}

export class Path2D {
  points: Vector2[];

  constructor(points: number[][]) {
    this.points = points.map((p) => new Vector2(p as [number, number]));
  }

  toSVGPath() {
    return this.points.map((p, i) => {
      if (i == 0) {
        return ["M", p.x, p.y];
      } else if (i == 1) {
        return ["L", p.x, p.y];
      } else if (i == this.points.length - 1) {
        return [p.x, p.y, "Z"];
      } else {
        return [p.x, p.y];
      }
    }).flat().join(" ");
  }
}
