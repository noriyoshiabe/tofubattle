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

export function createCirclePath({
  radius,
  segments,
  y,
}: {
  radius: number;
  segments: number;
  y: number;
}) {
  const thetaStart = 0;
  const thetaLength = Math.PI * 2;

  const points: number[][] = [];

  for (let i = 0; i < segments; i++) {
    const u = i / segments;
    const theta = thetaStart + u * thetaLength;
    const x = - radius * Math.cos(theta);
    const z = radius * Math.sin(theta);
    points.push([x, y, z]);
  }

  return new Path3D(points);
}
