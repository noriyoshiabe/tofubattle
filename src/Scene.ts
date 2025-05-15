import { mat4 } from "gl-matrix";
import { loadShader } from './Util';
import vertShaderSrc from './Scene.vert?raw';
import fragShaderSrc from './Scene.frag?raw';
import Engine from './Engine';
import type { Model } from './Engine';

type ProgramInfo = {
  program: WebGLProgram;
  attribute: {
    vertexPosition: number;
    vertexColor: number;
    instancePosition: number;
  };
  uniform: {
    projectionMatrix: WebGLUniformLocation | null;
    viewMatrix: WebGLUniformLocation | null;
    modelMatrix: WebGLUniformLocation | null;
  }
};

type BufferInfo = {
  vertex: WebGLBuffer;
  instancePosition: WebGLBuffer;
  index: WebGLBuffer;
  indexCount: number;
  instanceCount: number;
};

export default class Scene implements Model {
  programInfo: ProgramInfo;
  bufferInfo: BufferInfo;
  modelMatrix: mat4;
  minX: number = -19.5;
  maxX: number = 19.5;
  minZ: number = -19.5;
  maxZ: number = 19.5;

  constructor(ge: Engine) {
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
        instancePosition: gl.getAttribLocation(shaderProgram, "aInstancePosition"),
      },
      uniform: {
        projectionMatrix: gl.getUniformLocation(shaderProgram, "uProjectionMatrix"),
        viewMatrix: gl.getUniformLocation(shaderProgram, "uViewMatrix"),
        modelMatrix: gl.getUniformLocation(shaderProgram, "uModelMatrix"),
      },
    };

    Object.values(programInfo.attribute).forEach((r) => gl.enableVertexAttribArray(r));

    return programInfo;
  }

  initBuffer(gl: WebGL2RenderingContext): BufferInfo {
    const positions = [
      0.0, 0.0, 0.0,
      0.0, 0.0, 1.0,
      1.0, 0.0, 0.0,
      1.0, 0.0, 1.0,
    ];

    const colors = [
      0.5, 0.5, 0.8, 1.0,
      0.5, 0.5, 0.8, 1.0,
      0.5, 0.5, 0.8, 1.0,
      0.5, 0.5, 0.8, 1.0,
    ];

    const vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions.concat(colors)), gl.STATIC_DRAW);

    const indices = [
      0, 1, 3, 2,
    ];

    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const instancePositionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instancePositionBuffer);

    let instancePositions = [];
    for (let x = this.minX - 0.5; x <= this.maxX - 0.5; x++) {
      for (let z = this.minZ - 0.5; z <= this.maxZ - 0.5; z++) {
        instancePositions.push(x, 0, z);
      }
    }

    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(instancePositions), gl.STATIC_DRAW);

    return {
      vertex: vertexBuffer,
      instancePosition: instancePositionBuffer,
      index: indexBuffer,
      indexCount: indices.length,
      instanceCount: instancePositions.length / 3,
    };
  }

  update(_: Engine) {
    mat4.translate(this.modelMatrix, this.modelMatrix, [0, 0, 0]);
  }

  render({gl, camera}: Engine) {
    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexColor, 4, gl.FLOAT, false, 0, 12 * 4);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instancePosition);
    gl.vertexAttribPointer(this.programInfo.attribute.instancePosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(this.programInfo.attribute.instancePosition, 1);

    gl.uniformMatrix4fv(this.programInfo.uniform.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.modelMatrix, false, this.modelMatrix);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index);
    gl.drawElementsInstanced(gl.LINE_LOOP, this.bufferInfo.indexCount, gl.UNSIGNED_SHORT, 0, this.bufferInfo.instanceCount);
  }
}
