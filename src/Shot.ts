import { vec3 } from "gl-matrix";
import { loadShader } from './Util';
import vertShaderSrc from './Shot.vert?raw';
import fragShaderSrc from './Shot.frag?raw';
import Engine from './Engine';
import type { Model } from './Engine';

type ProgramInfo = {
  program: WebGLProgram;
  attrbute: {
    vertexPosition: number;
    colorPosition: number;
    instancePosition: number;
  };
  uniform: {
    projectionMatrix: WebGLUniformLocation | null;
    viewMatrix: WebGLUniformLocation | null;
  }
};

type BufferInfo = {
  vertex: WebGLBuffer;
  instancePosition: WebGLBuffer;
  index: WebGLBuffer;
  indexCount: number;
  instanceCount: number;
};

export default class Shot implements Model {
  programInfo: ProgramInfo;
  bufferInfo: BufferInfo;
  shotAt: number;
  instancePositions: Array<number>;

  constructor(ge: Engine) {
    this.instancePositions = [
      -1, 0.5, 0,
      1,  0.5, 0,
    ];
    this.shotAt = 0;

    this.programInfo = ge.initShader<ProgramInfo>(this);
    this.bufferInfo = ge.initBuffer<BufferInfo>(this);
  }

  initShader(gl: WebGL2RenderingContext): ProgramInfo {
    const shaderProgram = gl.createProgram();

    gl.attachShader(shaderProgram, loadShader(gl, gl.VERTEX_SHADER, vertShaderSrc));
    gl.attachShader(shaderProgram, loadShader(gl, gl.FRAGMENT_SHADER, fragShaderSrc));
    gl.linkProgram(shaderProgram);

    if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
      throw new Error(`Unable to initialize the shader program: ${gl.getProgramInfoLog(shaderProgram)}`);
    }

    return {
      program: shaderProgram,
      attrbute: {
        vertexPosition: gl.getAttribLocation(shaderProgram, "aVertexPosition"),
        colorPosition: gl.getAttribLocation(shaderProgram, "aVertexColor"),
        instancePosition: gl.getAttribLocation(shaderProgram, "aInstancePosition"),
      },
      uniform: {
        projectionMatrix: gl.getUniformLocation(shaderProgram, "uProjectionMatrix"),
        viewMatrix: gl.getUniformLocation(shaderProgram, "uViewMatrix"),
      },
    };
  }

  initBuffer(gl: WebGL2RenderingContext) {
    const positions = [
      0.0, 0.0, 0.0,
    ];

    const colors = [
      1.0, 1.0, 0.0, 1.0,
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

    const instancePositionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instancePositionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.instancePositions), gl.DYNAMIC_DRAW);

    return {
      vertex: vertexBuffer,
      instancePosition: instancePositionBuffer,
      index: indexBuffer,
      indexCount: indices.length,
      instanceCount: this.instancePositions.length / 3,
    };
  }

  update(ge: Engine) {
    if (ge.keys["Space"] && 100 < ge.start - this.shotAt) {
      this.shotAt = ge.start;
      this.instancePositions[2] = 0;
      this.instancePositions[5] = 0;
    } else {
      let v = vec3.fromValues(0, 0, 1);
      vec3.scale(v, v, ge.dt / 20);
      this.instancePositions[2] += v[2];
      this.instancePositions[5] += v[2];
    }
  }

  render({gl, camera}: Engine) {
    gl.useProgram(this.programInfo.program);

    gl.enableVertexAttribArray(this.programInfo.attrbute.vertexPosition);
    gl.enableVertexAttribArray(this.programInfo.attrbute.instancePosition);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex);
    gl.vertexAttribPointer(this.programInfo.attrbute.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribPointer(this.programInfo.attrbute.colorPosition, 4, gl.FLOAT, false, 0, 3 * 4);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instancePosition);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(this.instancePositions));
    gl.vertexAttribPointer(this.programInfo.attrbute.instancePosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(this.programInfo.attrbute.instancePosition, 1);

    gl.uniformMatrix4fv(this.programInfo.uniform.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.viewMatrix, false, camera.viewMatrix);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index);
    gl.drawElementsInstanced(gl.POINTS, this.bufferInfo.indexCount, gl.UNSIGNED_SHORT, 0, this.bufferInfo.instanceCount);
  }
}
