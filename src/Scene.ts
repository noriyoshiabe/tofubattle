import { mat4 } from "gl-matrix";
import { loadShader } from './Util';
import vertShaderSrc from './Scene.vert?raw';
import fragShaderSrc from './Scene.frag?raw';
import Engine from './Engine';
import type { Model } from './Engine';
import Camera from './Camera';

type ProgramInfo = {
  program: WebGLProgram;
  attrbute: {
    vertexPosition: number;
    instancePosition: number;
    colorPosition: number;
  };
  uniform: {
    projectionMatrix: WebGLUniformLocation | null;
    viewMatrix: WebGLUniformLocation | null;
    modelMatrix: WebGLUniformLocation | null;
  }
};

type BufferInfo = {
  position: WebGLBuffer;
  color: WebGLBuffer;
  instancePosition: WebGLBuffer;
  index: WebGLBuffer;
  indexCount: number;
  instanceCount: number;
};

export default class Scene implements Model {
  programInfo: ProgramInfo;
  bufferInfo: BufferInfo;
  modelMatrix: mat4;

  constructor(ge: Engine) {
    this.programInfo = ge.initShader<ProgramInfo>(this);
    this.bufferInfo = ge.initBuffer<BufferInfo>(this);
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

    return {
      program: shaderProgram,
      attrbute: {
        vertexPosition: gl.getAttribLocation(shaderProgram, "aVertexPosition"),
        instancePosition: gl.getAttribLocation(shaderProgram, "aInstancePosition"),
        colorPosition: gl.getAttribLocation(shaderProgram, "aVertexColor"),
      },
      uniform: {
        projectionMatrix: gl.getUniformLocation(shaderProgram, "uProjectionMatrix"),
        viewMatrix: gl.getUniformLocation(shaderProgram, "uViewMatrix"),
        modelMatrix: gl.getUniformLocation(shaderProgram, "uModelMatrix"),
      },
    };
  }

  initBuffer(gl: WebGL2RenderingContext): BufferInfo {
    const positions = [
      0.0, 0.0, 0.0,
      0.0, 0.0, 1.0,
      1.0, 0.0, 0.0,
      1.0, 0.0, 1.0,
    ];

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

    const colors = [
      0.5, 0.5, 0.8, 1.0,
      0.5, 0.5, 0.8, 1.0,
      0.5, 0.5, 0.8, 1.0,
      0.5, 0.5, 0.8, 1.0,
    ];

    const colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);

    const indices = [
      0, 1, 3, 2,
    ];

    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const instancePositionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instancePositionBuffer);

    let instancePositions = [];
    for (let x = -6; x <= 5; x++) {
      for (let z = -6; z <= 5; z++) {
        instancePositions.push(x, 0, z);
      }
    }

    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(instancePositions), gl.STATIC_DRAW);

    return {
      position: positionBuffer,
      color: colorBuffer,
      instancePosition: instancePositionBuffer,
      index: indexBuffer,
      indexCount: indices.length,
      instanceCount: instancePositions.length / 3,
    };
  }

  update(_: number) {
    mat4.translate(this.modelMatrix, this.modelMatrix, [0, 0, 0]);
  }

  render(gl: WebGL2RenderingContext, camera: Camera) {
    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.position);
    gl.enableVertexAttribArray(this.programInfo.attrbute.vertexPosition);
    gl.vertexAttribPointer(this.programInfo.attrbute.vertexPosition, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.color);
    gl.enableVertexAttribArray(this.programInfo.attrbute.colorPosition);
    gl.vertexAttribPointer(this.programInfo.attrbute.colorPosition, 4, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instancePosition);
    gl.enableVertexAttribArray(this.programInfo.attrbute.instancePosition);
    gl.vertexAttribPointer(this.programInfo.attrbute.instancePosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(this.programInfo.attrbute.instancePosition, 1);

    gl.uniformMatrix4fv(this.programInfo.uniform.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.modelMatrix, false, this.modelMatrix);

    gl.drawElementsInstanced(gl.LINE_LOOP, this.bufferInfo.indexCount, gl.UNSIGNED_SHORT, 0, this.bufferInfo.instanceCount);
  }
}
