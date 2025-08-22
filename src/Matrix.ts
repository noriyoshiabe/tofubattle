import { vec3, vec2, mat4, glMatrix } from "gl-matrix";

export type Vector2Type = [number, number] | Float32Array | Vector2;
export type Vector3Type = [number, number, number] | Float32Array | Vector3;
export type Matrix4Type =
  | [number, number, number, number,
     number, number, number, number,
     number, number, number, number,
     number, number, number, number]
  | Float32Array | Matrix4;

export class Vector2 extends Float32Array {
  constructor(x: number | Vector2Type | ArrayBuffer = 0, y: number = 0) {
    if (x instanceof ArrayBuffer) {
      super(x);
    } else if (x instanceof Float32Array || x instanceof Array) {
      super([x[0] ?? 0, x[1] ?? 0]);
    } else {
      super([x, y]);
    }
  }

  get x() {
    return this[0];
  }

  get y() {
    return this[1];
  }

  set x(x: number) {
    this[0] = x;
  }

  set y(y: number) {
    this[1] = y;
  }

  get cssTranslate() {
    return `translate(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px)`;
  }

  clone() {
    return new Vector2(this);
  }

  copy(v: Vector2Type) {
    return vec2.copy(this, v) as Vector2;
  }

  assign(x: number, y: number) {
    return vec2.set(this, x, y) as Vector2;
  }
  
  add(v: Vector2Type) {
    return vec2.add(this, this, v) as Vector2;
  }

  subtract(v: Vector2Type) {
    return vec2.subtract(this, this, v) as Vector2;
  }

  normalize() {
    return vec2.normalize(this, this) as Vector2;
  }

  scale(scale: number) {
    return vec2.scale(this, this, scale) as Vector2;
  }
  
  rotate(center: Vector2Type, degree: number) {
    return vec2.rotate(this, this, center, glMatrix.toRadian(degree)) as Vector2;
  }

  lerp(v: Vector2Type, t: number) {
    return vec2.lerp(this, this, v, t) as Vector2;
  }

  equals(v: Vector2Type) {
    return vec2.equals(this, v);
  }

  distance(v: Vector2Type) {
    return vec2.distance(this, v);
  }

  magnitude() {
    return vec2.length(this);
  }

  dot(v: Vector2Type) {
    return vec2.dot(this, v);
  }

  cross(v: Vector2Type) {
    return vec2.cross(vec3.create(), this, v)[2];
  }

  angle(v: Vector2Type) {
    return vec2.angle(this, v);
  }

  isZero() {
    return this.x == 0 && this.y == 0;
  }

  static random(scale: number) {
    return vec2.random(new Vector2(), scale) as Vector2;
  }
}

export class Vector3 extends Float32Array {
  constructor(x: number | Vector3Type | ArrayBuffer = 0, y: number = 0, z: number = 0) {
    if (x instanceof ArrayBuffer) {
      super(x);
    } else if (x instanceof Float32Array || x instanceof Array) {
      super([x[0] ?? 0, x[1] ?? 0, x[2] ?? 0]);
    } else {
      super([x, y, z]);
    }
  }

  get x() {
    return this[0];
  }

  get y() {
    return this[1];
  }

  get z() {
    return this[2];
  }

  set x(x: number) {
    this[0] = x;
  }

  set y(y: number) {
    this[1] = y;
  }

  set z(z: number) {
    this[2] = z;
  }

  clone() {
    return new Vector3(this);
  }

  copy(v: Vector3Type) {
    return vec3.copy(this, v) as Vector3;
  }

  assign(x: number, y: number, z: number) {
    return vec3.set(this, x, y, z) as Vector3;
  }
  
  add(v: Vector3Type) {
    return vec3.add(this, this, v) as Vector3;
  }

  subtract(v: Vector3Type) {
    return vec3.subtract(this, this, v) as Vector3;
  }

  normalize() {
    return vec3.normalize(this, this) as Vector3;
  }

  scale(scale: number) {
    return vec3.scale(this, this, scale) as Vector3;
  }

  rotateY(center: Vector3Type, degree: number) {
    return vec3.rotateY(this, this, center, glMatrix.toRadian(degree)) as Vector3;
  }

  lerp(v: Vector3Type, t: number) {
    return vec3.lerp(this, this, v, t) as Vector3;
  }

  transformMat4(m: Matrix4Type) {
    return vec3.transformMat4(this, this, m) as Vector3;
  }

  equals(v: Vector3Type) {
    return vec3.equals(this, v);
  }

  distance(v: Vector3Type) {
    return vec3.distance(this, v);
  }

  magnitude() {
    return vec3.length(this);
  }

  dot(v: Vector3Type) {
    return vec3.dot(this, v);
  }

  cross(v: Vector3Type) {
    return vec3.cross(this, this, v) as Vector3;
  }

  isZero() {
    return this.x == 0 && this.y == 0 && this.z == 0;
  }

  static random(scale: number) {
    return vec3.random(new Vector3(), scale) as Vector3;
  }
}

export class Matrix4 extends Float32Array {
  constructor(buffer?: ArrayBuffer) {
    if (buffer) {
      super(buffer);
    } else {
      super(16);
      this[0] = 1;
      this[5] = 1;
      this[10] = 1;
      this[15] = 1;
    }
  }

  clone() {
    return mat4.copy(new Matrix4(), this) as Matrix4;
  }

  copy(m: Matrix4Type) {
    return mat4.copy(this, m) as Matrix4;
  }

  translation() {
    return new Vector3(this[12], this[13], this[14]);
  }

  ortho(left: number, right: number, bottom: number, top: number, near: number, far: number) {
    return mat4.ortho(this, left, right, bottom, top, near, far) as Matrix4;
  }

  lookAt(eye: Vector3Type, center: Vector3Type, up: Vector3Type) {
    return mat4.lookAt(this, eye, center, up) as Matrix4;
  }

  invert() {
    return mat4.invert(this, this) as Matrix4;
  }

  transpose() {
    return mat4.transpose(this, this) as Matrix4;
  }

  translate(v: Vector3Type) {
    return mat4.translate(this, this, v) as Matrix4;
  }

  rotate(degree: number, axis: Vector3Type) {
    return mat4.rotate(this, this, glMatrix.toRadian(degree), axis) as Matrix4;
  }

  scale(v: Vector3Type) {
    return mat4.scale(this, this, v) as Matrix4;
  }

  multiply(m: Matrix4Type) {
    return mat4.multiply(this, this, m) as Matrix4;
  }

  static fromTranslation(v: Vector3Type) {
    return mat4.fromTranslation(new Matrix4(), v) as Matrix4;
  }

  static fromScaling(v: Vector3Type) {
    return mat4.fromScaling(new Matrix4(), v) as Matrix4;
  }

  static fromRotation(degree: number, axis: Vector3Type) {
    return mat4.fromRotation(new Matrix4(),  glMatrix.toRadian(degree), axis) as Matrix4;
  }
}
