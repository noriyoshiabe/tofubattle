import { Matrix4, Vector3, Vector2 } from "./Matrix";
import Engine from './Engine';
import Model from './Model';
import type { Ray, Geometry } from "./Geometry";

export default class Camera {
  ge: Engine;
  projectionMatrix: Matrix4;
  viewMatrix: Matrix4;
  projectViewMatrix: Matrix4;
  initialEye: Vector3;
  eyeVector: Vector3;
  eye: Vector3;
  center: Vector3;
  subject: Model | null = null;
  speed: number;
  rotation: number;
  targetRotation: number;

  constructor(ge: Engine) {
    this.ge = ge;
    this.projectionMatrix = new Matrix4();
    this.viewMatrix = new Matrix4();
    this.projectViewMatrix = new Matrix4();
    this.center = new Vector3(0, 0, 0);
    this.rotation = 0;
    this.targetRotation = 0;
    this.initialEye = new Vector3(-20, 21, -20);
    this.eyeVector = this.initialEye.clone().rotateY([0, 0, 0], this.rotation);
    this.eye = this.eyeVector.clone();
    this.speed = 100;
  }

  update({gl, dt}: Engine) {
    if (this.rotation != this.targetRotation) {
      const diff = this.targetRotation - this.rotation;
      this.rotation = this.rotation + diff * (dt / 1000) * 2;
      this.eyeVector.copy(this.initialEye).rotateY([0, 0, 0], this.rotation);

      if (0.1 > Math.abs(diff)) {
        this.rotation = this.targetRotation;
      }
    }
    
    if (this.subject) {
      const focusPoint = this.subject.focusPoint;
      const point = this.projectUnit(focusPoint);
      const scaleToNearestScreenEdge = Math.min(1.0, Math.max(Math.abs(point.x), Math.abs(point.y)));
      const currentSpeed = this.speed * 0.08 * scaleToNearestScreenEdge;

      this.center.lerp(focusPoint, currentSpeed * (dt / 1000));
    }

    this.eye.copy(this.eyeVector).add(this.center);

    const aspect = gl.canvas.width / gl.canvas.height;
    let scale = 6;
    if (gl.canvas.width < gl.canvas.height) {
      scale /= aspect;
    }
    this.projectionMatrix.ortho(-scale * aspect, scale * aspect, -scale, scale, 0, 100);
    this.viewMatrix.lookAt(this.eye, this.center, [0, 1, 0]);
    this.projectViewMatrix.copy(this.projectionMatrix).multiply(this.viewMatrix);
  }

  get screenWidth() {
    return this.ge.gl.canvas.width / window.devicePixelRatio;
  }

  get screenHeight() {
    return this.ge.gl.canvas.height / window.devicePixelRatio;
  }

  projectUnit(worldPoint: Vector3) {
    let point = worldPoint.clone();
    point.transformMat4(this.projectViewMatrix);
    return new Vector2(point.x, point.y);
  }

  project(worldPoint: Vector3) {
    let point = this.projectUnit(worldPoint);
    return new Vector2((point.x + 1) / 2 * this.screenWidth, (-point.y + 1) / 2 * this.screenHeight);
  }

  unproject(screenPoint: Vector2) {
    let inverseProjectView = this.projectViewMatrix.clone().invert();

    let point = new Vector3(screenPoint.x / this.screenWidth * 2 - 1, screenPoint.y * -1 / this.screenHeight * 2 + 1, 0);
    point.transformMat4(inverseProjectView);
    return point.subtract(this.center);
  }

  createRay(screenPoint: Vector2): Ray {
    return {
      origin: this.unproject(screenPoint).add(this.eye),
      direction: this.eyeVector.clone().normalize(),
    };
  }

  raycast(screenPoint: Vector2, geometry: Geometry) {
    const ray = this.createRay(screenPoint);
    return geometry.raycast(ray);
  }

  follow(subject: Model) {
    this.subject = subject;
  }
}
