import { Vector3 } from "./Matrix";

export type Ray = {
  origin: Vector3;
  direction: Vector3;
};

export interface Geometry {
  raycast(ray: Ray): Vector3 | null;
};

export class PlaneAtInfinity implements Geometry {
  point: Vector3;
  normal: Vector3;

  constructor(point: Vector3 | [number, number, number], normal: Vector3 | [number, number, number]) {
    this.point = (point instanceof Array) ? new Vector3(point) : point;
    this.normal = (normal instanceof Array) ? new Vector3(normal) : normal;
  }

  raycast(ray: Ray): Vector3 | null {
    // Reffered to https://qiita.com/edo_m18/items/c8808f318f5abfa8af1e

    const n = this.normal;
    const x = this.point;
    const h = n.dot(x);
    const x0 = ray.origin.clone();
    const m = ray.direction.clone();

    return x0.add(m.scale((h - n.dot(x0)) / n.dot(m)));
  }
}
