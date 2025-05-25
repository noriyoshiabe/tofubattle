import { mat4, vec3, vec2, glMatrix } from "gl-matrix";
import Engine from './Engine';

export interface Subject {
  position: vec3;
}

export default class Camera {
  ge: Engine;
  projectionMatrix: mat4;
  viewMatrix: mat4;
  perspective: boolean;
  rotation: number;
  targetRotation: number;
  initialEye: vec3;
  eyeVector: vec3;
  eye: vec3;
  center: vec3;
  subject?: Subject;
  offset: vec3;
  speed: number;
  currentSpeed: number;
  fixAngle: boolean = false;

  constructor(ge: Engine) {
    this.ge = ge;
    this.projectionMatrix = mat4.create();
    this.viewMatrix = mat4.create();
    this.perspective = false;
    this.rotation = 0;
    this.targetRotation = 0;
    this.initialEye = vec3.fromValues(-20, 20, -20);
    this.center = vec3.fromValues(0, 0, 0);
    this.offset = vec3.fromValues(-1, 0, -1);

    vec3.add(this.initialEye, this.initialEye, this.offset);
    vec3.add(this.center, this.center, this.offset);

    this.eyeVector = vec3.rotateY(vec3.create(), this.initialEye, vec3.create(), glMatrix.toRadian(this.rotation));
    this.eye = vec3.copy(vec3.create(), this.eyeVector);
    this.speed = 100;
    this.currentSpeed = this.speed;
  }

  update({gl, dt}: Engine) {
    this.rotation = this.rotation + (this.targetRotation - this.rotation) * (dt / 1000) * 8;
    this.eyeVector = vec3.rotateY(vec3.create(), this.initialEye, vec3.create(), glMatrix.toRadian(this.rotation));

    const aspect = gl.canvas.width / gl.canvas.height;

    if (this.subject) {
      const subjectPosition = vec3.add(vec3.create(), this.subject.position, this.offset);

      if (!this.fixAngle) {
        const point = this.projectUnit(subjectPosition);
        const scaleX = 1 < aspect ? 1      : 1 / aspect;
        const scaleY = 1 < aspect ? aspect : 1;

        let cornerAdjustment = 1;
        const v = vec2.distance(point, vec2.create());
        if (1 < v) {
          cornerAdjustment = 1 / (v * 1.5); // 1.5 is a magic number...
        }
        
        this.currentSpeed = Math.max(Math.abs(point[0]) * scaleX, Math.abs(point[1]) * scaleY) * this.speed * 0.04 * cornerAdjustment;
      } else {
        this.currentSpeed = this.currentSpeed * (1 - dt / 200);
      }

      vec3.lerp(this.center, this.center, subjectPosition, this.currentSpeed * (dt / 1000));
    }

    vec3.add(this.eye, this.eyeVector, this.center);

    // TODO: Replace matrix libraly
    //   mat4.invert method of glMatrix has a bug and return null if perspective is set true.
    if (this.perspective) {
      mat4.perspective(this.projectionMatrix, glMatrix.toRadian(20), aspect, 0, 100);
      mat4.lookAt(this.viewMatrix, this.eye, this.center, [0, 1, 0]);
    } else {
      let scale = 6;
      if (gl.canvas.width < gl.canvas.height) {
        scale /= aspect;
      }
      mat4.ortho(this.projectionMatrix, -scale * aspect, scale * aspect, -scale, scale, 0, 100);
      mat4.lookAt(this.viewMatrix, this.eye, this.center, [0, 1, 0]);
    }
  }

  projectUnit(worldPoint: vec3) {
    let point = vec3.add(vec3.create(), vec3.create(), worldPoint);
    vec3.transformMat4(point, point, this.viewMatrix);
    vec3.transformMat4(point, point, this.projectionMatrix);
    return vec2.fromValues(point[0], point[1]);
  }

  project(worldPoint: vec3) {
    let point = this.projectUnit(worldPoint);
    return vec2.fromValues((point[0] + 1) / 2 * this.ge.gl.canvas.width, (-point[1] + 1) / 2 * this.ge.gl.canvas.height);
  }

  unproject(screenPoint: vec2) {
    let inverseProjection = mat4.invert(mat4.create(), this.projectionMatrix);
    let inverseView = mat4.invert(mat4.create(), this.viewMatrix);

    let point = vec3.fromValues(screenPoint[0], screenPoint[1], 0);
    vec3.set(point, point[0] / this.ge.gl.canvas.width * 2 - 1, screenPoint[1] * -1 / this.ge.gl.canvas.height * 2 + 1, 0);
    vec3.transformMat4(point, point, inverseProjection);
    vec3.transformMat4(point, point, inverseView);
    return vec3.subtract(point, point, this.center);
  }

  follow(subject: Subject) {
    this.subject = subject;
  }
}
