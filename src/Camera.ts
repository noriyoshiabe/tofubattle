import { mat4, glMatrix } from "gl-matrix";

export default class Camera {
  projectionMatrix: mat4;
  viewMatrix: mat4;
  perspective: boolean;
  gl: WebGL2RenderingContext;

  constructor(gl: WebGL2RenderingContext) {
    this.projectionMatrix = mat4.create();
    this.viewMatrix = mat4.create();
    this.perspective = false;
    this.gl = gl;
  }

  update(_: number) {
    const aspect = this.gl.canvas.width / this.gl.canvas.height;

    if (this.perspective) {
      mat4.perspective(this.projectionMatrix, glMatrix.toRadian(20), aspect, 0.1, 100);
      mat4.lookAt(this.viewMatrix, [-11, 11, -11], [0, -0.5, 0], [0, 1, 0]);
    } else {
      const scale = 3.5;
      mat4.ortho(this.projectionMatrix, -scale * aspect, scale * aspect, scale, -scale, -100, 100);
      mat4.lookAt(this.viewMatrix, [-2, 2, -2], [0, 0, 0], [0, 1, 0]);
    }
  }
}
