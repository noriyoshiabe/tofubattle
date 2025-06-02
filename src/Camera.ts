import { Matrix4, Vector3, Vector2 } from "./Matrix";
import Engine from './Engine';
import type { Ray, Geometry } from "./Geometry";

export interface Subject {
  position: Vector3;
}

export default class Camera {
  ge: Engine;
  projectionMatrix: Matrix4;
  viewMatrix: Matrix4;
  eyeVector: Vector3;
  eye: Vector3;
  center: Vector3;
  subject?: Subject;
  speed: number;

  constructor(ge: Engine) {
    this.ge = ge;
    this.projectionMatrix = new Matrix4();
    this.viewMatrix = new Matrix4();
    this.center = new Vector3(0, 0, 0);
    this.eyeVector = new Vector3(-20, 20, -20);
    this.eye = this.eyeVector.clone();
    this.speed = 100;
  }

  update({gl, dt}: Engine) {
    if (this.subject) {
      const point = this.projectUnit(this.subject.position);
      const scaleToNearestScreenEdge = Math.max(Math.abs(point.x), Math.abs(point.y));
      const currentSpeed = this.speed * 0.08 * scaleToNearestScreenEdge;

      const subjectPosition = this.subject.position.clone();
      this.center.lerp(subjectPosition, currentSpeed * (dt / 1000));
    }

    this.eye.copy(this.eyeVector).add(this.center);

    const aspect = gl.canvas.width / gl.canvas.height;
    let scale = 6;
    if (gl.canvas.width < gl.canvas.height) {
      scale /= aspect;
    }
    this.projectionMatrix.ortho(-scale * aspect, scale * aspect, -scale, scale, 0, 100);
    this.viewMatrix.lookAt(this.eye, this.center, [0, 1, 0]);
  }

  projectUnit(worldPoint: Vector3) {
    let point = worldPoint.clone();
    point.transformMat4(this.viewMatrix);
    point.transformMat4(this.projectionMatrix);
    return new Vector2(point.x, point.y);
  }

  project(worldPoint: Vector3) {
    let point = this.projectUnit(worldPoint);
    return new Vector2((point.x + 1) / 2 * this.ge.gl.canvas.width, (-point.y + 1) / 2 * this.ge.gl.canvas.height);
  }

  unproject(screenPoint: Vector2) {
    let inverseProjection = this.projectionMatrix.clone().invert();
    let inverseView = this.viewMatrix.clone().invert();

    let point = new Vector3(screenPoint.x / this.ge.gl.canvas.width * 2 - 1, screenPoint.y * -1 / this.ge.gl.canvas.height * 2 + 1, 0);
    point.transformMat4(inverseProjection);
    point.transformMat4(inverseView);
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

  follow(subject: Subject) {
    this.subject = subject;
  }
}
