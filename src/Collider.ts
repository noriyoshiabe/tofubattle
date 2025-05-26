import { Vector3, Matrix4 } from "./Matrix";

export abstract class Collider {
  target: object;

  abstract collideTo(c: Collider): boolean;
  abstract collideToPoint(c: Collider): boolean;
  abstract collideToAABB(c: Collider): boolean;
  abstract collideToSphere(c: Collider): boolean;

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

  protected isCollideAABB2AABB(_c1: AABBCollider, _c2: AABBCollider) {
    return false; // TODO
  }

  protected isCollideAABB2Sphere(_a: AABBCollider, _c: SphereCollider) {
    return false; // TODO
  }

  protected isCollideSphere2Sphere(s1: SphereCollider, s2: SphereCollider) {
    return s1.transformedCenter.distance(s2.transformedCenter) <= s1.radius + s2.radius;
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
}
