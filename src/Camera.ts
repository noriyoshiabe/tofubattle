import { mat4, glMatrix } from "gl-matrix";
import Engine from './Engine';

export default class Camera {
  projectionMatrix: mat4;
  viewMatrix: mat4;
  perspective: boolean;

  constructor(_: Engine) {
    this.projectionMatrix = mat4.create();
    this.viewMatrix = mat4.create();
    this.perspective = false;
  }

  update({gl}: Engine) {
    const aspect = gl.canvas.width / gl.canvas.height;

    if (this.perspective) {
      mat4.perspective(this.projectionMatrix, glMatrix.toRadian(20), aspect, 0, 100);
      mat4.lookAt(this.viewMatrix, [-20, 20, -20], [0, -1, 0], [0, 1, 0]);
    } else {
      const scale = 6;
      mat4.ortho(this.projectionMatrix, -scale * aspect, scale * aspect, -scale, scale, -100, 100);
      mat4.lookAt(this.viewMatrix, [-2, 2, -2], [0, 0, 0], [0, 1, 0]);
    }
  }
}
