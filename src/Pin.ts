import { mat4, vec2, vec3 } from "gl-matrix";
import { loadShader } from './Util';
import vertShaderSrc from './Pin.vert?raw';
import fragShaderSrc from './Pin.frag?raw';
import Engine from './Engine';
import type { Model } from './Engine';

type ProgramInfo = {
  program: WebGLProgram;
  attribute: {
    vertexPosition: number;
    vertexColor: number;
  };
  uniform: {
    projectionMatrix: WebGLUniformLocation | null;
    viewMatrix: WebGLUniformLocation | null;
    modelMatrix: WebGLUniformLocation | null;
    state: WebGLUniformLocation | null;
  };
};

type BufferInfo = {
  vertex: WebGLBuffer;
  index: WebGLBuffer;
  indexCount: number;
};

export default class Pin implements Model {
  ge: Engine;
  programInfo: ProgramInfo;
  bufferInfo: BufferInfo;
  modelMatrix: mat4;
  state: number = 0;

  constructor(ge: Engine) {
    this.ge = ge;
    this.programInfo = this.initShader(ge.gl);
    this.bufferInfo = this.initBuffer(ge.gl);
    this.modelMatrix = mat4.create();
  }

  initShader(gl: WebGL2RenderingContext): ProgramInfo {
    const shaderProgram = gl.createProgram();

    gl.attachShader(shaderProgram, loadShader(gl, gl.VERTEX_SHADER, vertShaderSrc));
    gl.attachShader(shaderProgram, loadShader(gl, gl.FRAGMENT_SHADER, fragShaderSrc));
    gl.linkProgram(shaderProgram);

    if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
      throw new Error(`Unable to initialize the shader program: ${gl.getProgramInfoLog(shaderProgram)}`);
    }

    const programInfo = {
      program: shaderProgram,
      attribute: {
        vertexPosition: gl.getAttribLocation(shaderProgram, "aVertexPosition"),
        vertexColor: gl.getAttribLocation(shaderProgram, "aVertexColor"),
      },
      uniform: {
        projectionMatrix: gl.getUniformLocation(shaderProgram, "uProjectionMatrix"),
        viewMatrix: gl.getUniformLocation(shaderProgram, "uViewMatrix"),
        modelMatrix: gl.getUniformLocation(shaderProgram, "uModelMatrix"),
        state: gl.getUniformLocation(shaderProgram, "uState"),
      },
    };

    Object.values(programInfo.attribute).forEach((r) => gl.enableVertexAttribArray(r));

    return programInfo;
  }

  initBuffer(gl: WebGL2RenderingContext) {
    const positions = [
      0.0, 0.0, 0.0,
    ];

    const colors = [
      0.5, 0.5, 1.0, 0.4,
    ];

    const vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions.concat(colors)), gl.STATIC_DRAW);

    const indices = [
      0
    ];

    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    return {
      vertex: vertexBuffer,
      index: indexBuffer,
      indexCount: indices.length,
    };
  }

  update({camera, gl}: Engine) {
    let point = camera.unproject(vec2.fromValues(gl.canvas.width - 20, gl.canvas.height - 20));
    vec3.add(point, point, camera.eye);
    this.modelMatrix = mat4.fromTranslation(mat4.create(), point);

    // XXX: Dirty work
    const W = 50;
    let p = this.ge.controller.touchShotPoint;
    p = vec2.fromValues(gl.canvas.width - p[0], gl.canvas.height - p[1]);
    let willToggle = false;
    let seq = this.ge.controller.keys["Space"];
    if (seq) {
      if (W > p[0] && W > p[1]) {
        willToggle = true;
        this.ge.controller.keys["Space"] = 0;
      }
    }

    p = this.ge.controller.touchStartPoint;
    p = vec2.fromValues(gl.canvas.width - p[0], gl.canvas.height - p[1]);
    seq = this.ge.controller.touches[0];
    if (seq) {
      if (W > p[0] && W > p[1]) {
        willToggle = true;
        this.ge.controller.touches[0] = 0;
        this.ge.controller.touchCount = 0; // Oh my...
      }
    }

    if (willToggle) {
      this.state = Number(!this.state);
      camera.fixAngle = !!this.state;
    }
  }

  render({gl, camera}: Engine) {
    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexColor, 4, gl.FLOAT, false, 0, 3 * 4);

    gl.uniformMatrix4fv(this.programInfo.uniform.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.modelMatrix, false, this.modelMatrix);
    gl.uniform1i(this.programInfo.uniform.state, this.state);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index);
    gl.drawElements(gl.POINTS, this.bufferInfo.indexCount, gl.UNSIGNED_SHORT, 0);
  }
}
