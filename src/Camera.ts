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
  eye: vec3;
  center: vec3;
  subject?: Subject;
  speed: number;
  fixAngle: boolean = false;

  constructor(ge: Engine) {
    this.ge = ge;
    this.projectionMatrix = mat4.create();
    this.viewMatrix = mat4.create();
    this.perspective = false;
    this.eye = vec3.fromValues(-20, 20, -20);
    this.center = vec3.fromValues(0, 0, 0);
    this.speed = 1;
  }

  update({gl, dt}: Engine) {
    if (this.subject && !this.fixAngle) {
      vec3.lerp(this.center, this.center, this.subject.position, this.speed * (dt / 1000));
      vec3.add(this.eye, vec3.fromValues(-20, 20, -20), this.center);
    }

    const aspect = gl.canvas.width / gl.canvas.height;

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

  unproject(screenPoint: vec2) {
    let inverseProjection = mat4.invert(mat4.create(), this.projectionMatrix);
    let inverseView = mat4.invert(mat4.create(), this.viewMatrix);

    let point = vec3.fromValues(screenPoint[0], screenPoint[1], 0);
    vec3.set(point, point[0] / this.ge.gl.canvas.width * 2 - 1, screenPoint[1] * -1 / this.ge.gl.canvas.height * 2 + 1, 0);
    vec3.transformMat4(point, point, inverseProjection);
    vec3.transformMat4(point, point, inverseView);
    return vec3.subtract(point, point, this.center);
  }

  get eyeVector() {
    let ret = vec3.subtract(vec3.create(), this.eye, this.center);
    return vec3.normalize(ret, ret);
  }

  follow(subject: Subject) {
    this.subject = subject;
  }
}
