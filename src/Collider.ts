import { vec3, mat4 } from "gl-matrix";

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
    return vec3.equals(p1.position, p2.position);
  }

  protected isCollidePoint2AABB(p: PointCollider, a: AABBCollider) {
    const pos = p.transformedPosition;
    const min = a.transformedMin;
    const max = a.transformedMax;

    return min[0] <= pos[0] && pos[0] <= max[0]
        && min[1] <= pos[1] && pos[1] <= max[1]
        && min[2] <= pos[2] && pos[2] <= max[2];
  }

  protected isCollidePoint2Sphere(p: PointCollider, s: SphereCollider) {
    const pos = p.transformedPosition;
    const distance = vec3.distance(pos, s.transformedCenter);
    return distance <= s.radius;
  }

  protected isCollideAABB2AABB(_c1: AABBCollider, _c2: AABBCollider) {
    return false; // TODO
  }

  protected isCollideAABB2Sphere(_a: AABBCollider, _c: SphereCollider) {
    return false; // TODO
  }

  protected isCollideSphere2Sphere(s1: SphereCollider, s2: SphereCollider) {
    return vec3.distance(s1.transformedCenter, s2.transformedCenter) <= s1.radius + s2.radius;
  }
}

export class PointCollider extends Collider {
  position: vec3;
  transform: mat4;

  constructor(target: object, position: vec3) {
    super(target);
    this.position = position;
    this.transform = mat4.create();
  }

  get transformedPosition() {
    return vec3.transformMat4(vec3.create(), this.position, this.transform);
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
  min: vec3;
  max: vec3;
  transform: mat4 = mat4.create();

  constructor(target: object, center: vec3, radius: number) {
    super(target);
    this.min = vec3.fromValues(center[0] - radius, center[1] - radius, center[2] - radius);
    this.max = vec3.fromValues(center[0] + radius, center[1] + radius, center[2] + radius);
    this.transform = mat4.create();
  }

  collideTo(c: Collider): boolean {
    return c.collideToAABB(this);
  }

  get transformedMin() {
    return vec3.transformMat4(vec3.create(), this.min, this.transform);
  }

  get transformedMax() {
    return vec3.transformMat4(vec3.create(), this.max, this.transform);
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
  center: vec3;
  radius: number;
  transform: mat4 = mat4.create();

  constructor(target: object, center: vec3, radius: number) {
    super(target);
    this.center = center;
    this.radius = radius;
    this.transform = mat4.create();
  }

  collideTo(c: Collider): boolean {
    return c.collideToSphere(this);
  }

  get transformedCenter() {
    return vec3.transformMat4(vec3.create(), this.center, this.transform);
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
