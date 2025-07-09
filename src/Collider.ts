import { Vector3, Matrix4 } from "./Matrix";

export abstract class Collider {
  target: object;
  velocity: number = 0;

  abstract collideTo(c: Collider): boolean;
  abstract collideToPoint(c: Collider): boolean;
  abstract collideToAABB(c: Collider): boolean;
  abstract collideToSphere(c: Collider): boolean;
  abstract collideToPlane(c: Collider): boolean;

  constructor(target: object) {
    this.target = target;
  }

  protected isCollidePoint2Point(p1: PointCollider, p2: PointCollider) {
    return p1.position.equals(p2.position);
  }

  protected isCollidePoint2AABB(p: PointCollider, a: AABBCollider) {
    const pos = p.transformedPosition;
    const min = a.transformedMin;
    const max = a.transformedMax;

    return min.x <= pos.x && pos.x <= max.x
        && min.y <= pos.y && pos.y <= max.y
        && min.z <= pos.z && pos.z <= max.z;
  }

  protected isCollidePoint2Sphere(p: PointCollider, s: SphereCollider) {
    return p.transformedPosition.distance(s.transformedCenter) <= s.radius;
  }

  protected isCollidePoint2Plane(_p: PointCollider, _pl: PlaneCollider): boolean {
    return false; // TODO
  }

  protected isCollideAABB2AABB(_c1: AABBCollider, _c2: AABBCollider) {
    return false; // TODO
  }

  protected isCollideAABB2Sphere(_a: AABBCollider, _c: SphereCollider) {
    return false; // TODO
  }

  protected isCollideAABB2Plane(_a: AABBCollider, _pl: PlaneCollider): boolean {
    return false; // TODO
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

  protected isCollidePlane2Plane(_pl1: PlaneCollider, _pl2: PlaneCollider): boolean {
    return false; // TODO
  }
}

export class PointCollider extends Collider {
  position: Vector3;
  transform: Matrix4;

  constructor(target: object, position: Vector3) {
    super(target);
    this.position = position;
    this.transform = new Matrix4();
  }

  get transformedPosition() {
    return this.position.clone().transformMat4(this.transform);
  }

  collideTo(c: Collider): boolean {
    return c.collideToPoint(this);
  }

  collideToPoint(c: Collider): boolean {
    return this.isCollidePoint2Point(this, c as PointCollider);
  }

  collideToAABB(c: Collider): boolean {
    return this.isCollidePoint2AABB(this, c as AABBCollider);
  }

  collideToSphere(c: Collider): boolean {
    return this.isCollidePoint2Sphere(this, c as SphereCollider);
  }

  collideToPlane(c: Collider): boolean {
    return this.isCollidePoint2Plane(this, c as PlaneCollider);
  }
}

export class AABBCollider extends Collider {
  min: Vector3;
  max: Vector3;
  transform: Matrix4;

  constructor(target: object, center: Vector3, radius: number) {
    super(target);
    this.min = new Vector3(center.x - radius, center.y - radius, center.z - radius);
    this.max = new Vector3(center.x + radius, center.y + radius, center.z + radius);
    this.transform = new Matrix4();
  }

  collideTo(c: Collider): boolean {
    return c.collideToAABB(this);
  }

  get transformedMin() {
    return this.min.clone().transformMat4(this.transform);
  }

  get transformedMax() {
    return this.max.clone().transformMat4(this.transform);
  }

  collideToPoint(c: Collider): boolean {
    return this.isCollidePoint2AABB(c as PointCollider, this);
  }

  collideToAABB(c: Collider): boolean {
    return this.isCollideAABB2AABB(this, c as AABBCollider);
  }

  collideToSphere(c: Collider): boolean {
    return this.isCollideAABB2Sphere(this, c as SphereCollider);
  }

  collideToPlane(c: Collider): boolean {
    return this.isCollideAABB2Plane(this, c as PlaneCollider);
  }
}

export class SphereCollider extends Collider {
  center: Vector3;
  radius: number;
  transform: Matrix4;

  constructor(target: object, center: Vector3, radius: number) {
    super(target);
    this.center = center;
    this.radius = radius;
    this.transform = new Matrix4();
  }

  collideTo(c: Collider): boolean {
    return c.collideToSphere(this);
  }

  get transformedCenter() {
    return this.center.clone().transformMat4(this.transform);
  }

  collideToPoint(c: Collider): boolean {
    return this.isCollidePoint2Sphere(c as PointCollider, this);
  }

  collideToAABB(c: Collider): boolean {
    return this.isCollideAABB2Sphere(c as AABBCollider, this);
  }

  collideToSphere(c: Collider): boolean {
    return this.isCollideSphere2Sphere(this, c as SphereCollider);
  }

  collideToPlane(c: Collider): boolean {
    return this.isCollideSphere2Plane(this, c as PlaneCollider);
  }
}

export class PlaneCollider extends Collider {
  points: Vector3[];
  normal: Vector3;
  transform: Matrix4;

  constructor(target: object, points: Vector3[]) {
    super(target);
    this.points = points;
    this.normal = points[0].clone().cross(points[1]).normalize();
    this.transform = new Matrix4();
  }

  collideTo(c: Collider): boolean {
    return c.collideToPlane(this);
  }

  transformedPoint(index: number) {
    return this.points[index].clone().transformMat4(this.transform);
  }

  get transformedNormal() {
    return this.normal.clone().transformMat4(this.transform).normalize();
  }

  collideToPoint(c: Collider): boolean {
    return this.isCollidePoint2Plane(c as PointCollider, this);
  }

  collideToAABB(c: Collider): boolean {
    return this.isCollideAABB2Plane(c as AABBCollider, this);
  }

  collideToSphere(c: Collider): boolean {
    return this.isCollideSphere2Plane(c as SphereCollider, this);
  }

  collideToPlane(c: Collider): boolean {
    return this.isCollidePlane2Plane(this, c as PlaneCollider);
  }
}
