import { Vector3, Matrix4 } from "./Matrix";

export interface Collidable {
  modelMatrix: Matrix4;
}

export abstract class Collider {
  target: Collidable;
  velocity: number = 0;

  constructor(target: Collidable) {
    this.target = target;
  }

  abstract collideTo(c: Collider): boolean;

  collideToPoint(_: PointCollider): boolean {
    throw new Error(`collideToPoint not inplemented on class ${this.constructor.name}`);
  }

  collideToSphere(_: SphereCollider): boolean {
    throw new Error(`collideToSphere not inplemented on class ${this.constructor.name}`);
  }

  collideToPlane(_: PlaneCollider): boolean {
    throw new Error(`collideToPlane not inplemented on class ${this.constructor.name}`);
  }

  protected isCollidePoint2Sphere(p: PointCollider, s: SphereCollider) {
    return p.transformedPosition.distance(s.transformedCenter) <= s.radius;
  }

  protected isCollideSphere2Sphere(s1: SphereCollider, s2: SphereCollider) {
    return s1.transformedCenter.distance(s2.transformedCenter) <= s1.radius + s2.radius;
  }

  protected isCollideSphere2Plane(s: SphereCollider, pl: PlaneCollider): boolean {
    const p0 = pl.transformedPoint(0);
    const center = s.transformedCenter;
    const v = center.clone().subtract(p0);
    const n = pl.transformedNormal;
    const length = n.dot(v);

    if (s.radius <= Math.abs(length)) {
      return false;
    }

    const px = center.subtract(n.scale(length));

    const p1 = pl.transformedPoint(1);
    const v0 = p1.clone().subtract(p0);
    const vs0 = px.clone().subtract(p0);
    const c0 = v0.cross(vs0);

    const isEqualSign = (v1: Vector3, v2: Vector3) => {
      return Math.sign(v1.x) == Math.sign(v2.x) &&
        Math.sign(v1.y) == Math.sign(v2.y) &&
        Math.sign(v1.z) == Math.sign(v2.z);
    };

    const p2 = pl.transformedPoint(2);
    const v1 = p2.clone().subtract(p1);
    const vs1 = px.clone().subtract(p1);
    if (!isEqualSign(c0, v1.cross(vs1))) {
      return false;
    }

    const p3 = pl.transformedPoint(3);
    const v2 = p3.clone().subtract(p2);
    const vs2 = px.clone().subtract(p2);
    if (!isEqualSign(c0, v2.cross(vs2))) {
      return false;
    }

    const v3 = p0.clone().subtract(p3);
    const vs3 = px.clone().subtract(p3);
    if (!isEqualSign(c0, v3.cross(vs3))) {
      return false;
    }

    s.velocity = pl.velocity = Math.abs(length) / s.radius;

    return true;
  }
}

export class PointCollider extends Collider {
  position: Vector3;

  constructor(target: Collidable, position: Vector3) {
    super(target);
    this.position = position;
  }

  get transformedPosition() {
    return this.position.clone().transformMat4(this.target.modelMatrix);
  }

  collideTo(c: Collider): boolean {
    return c.collideToPoint(this);
  }

  collideToSphere(c: SphereCollider): boolean {
    return this.isCollidePoint2Sphere(this, c);
  }
}

export class SphereCollider extends Collider {
  center: Vector3;
  radius: number;

  constructor(target: Collidable, center: Vector3, radius: number) {
    super(target);
    this.center = center;
    this.radius = radius;
  }

  collideTo(c: Collider): boolean {
    return c.collideToSphere(this);
  }

  get transformedCenter() {
    return this.center.clone().transformMat4(this.target.modelMatrix);
  }

  collideToPoint(c: PointCollider): boolean {
    return this.isCollidePoint2Sphere(c, this);
  }

  collideToSphere(c: SphereCollider): boolean {
    return this.isCollideSphere2Sphere(this, c);
  }

  collideToPlane(c: PlaneCollider): boolean {
    return this.isCollideSphere2Plane(this, c);
  }
}

export class PlaneCollider extends Collider {
  points: Vector3[];
  normal: Vector3;

  constructor(target: Collidable, points: Vector3[]) {
    super(target);
    this.points = points;
    this.normal = points[0].clone().cross(points[1]).normalize();
  }

  collideTo(c: Collider): boolean {
    return c.collideToPlane(this);
  }

  transformedPoint(index: number) {
    return this.points[index].clone().transformMat4(this.target.modelMatrix);
  }

  get transformedNormal() {
    return this.normal.clone().transformMat4(this.target.modelMatrix).normalize();
  }

  collideToSphere(c: SphereCollider): boolean {
    return this.isCollideSphere2Plane(c, this);
  }
}
