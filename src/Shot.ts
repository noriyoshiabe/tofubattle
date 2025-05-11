import { vec3, mat4 } from "gl-matrix";
import { loadShader } from './Util';
import vertShaderSrc from './Shot.vert?raw';
import fragShaderSrc from './Shot.frag?raw';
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
  }
};

type BufferInfo = {
  vertex: WebGLBuffer;
  instancePosition: WebGLBuffer;
  index: WebGLBuffer;
  indexCount: number;
};

class Bullet {
  position: vec3;
  firedAt: number;

  constructor(m: mat4, now: number) {
    this.position = vec3.fromValues(0.5, 0.5, 1); // TODO: direction
    vec3.transformMat4(this.position, this.position, m);
    this.firedAt = now;
  }

  update(dt: number) {
    let v = vec3.fromValues(0, 0, 1 * dt / 20); // TODO: direction
    vec3.add(this.position, this.position, v);
  }

  expired(now: number) {
    return 1000 < now - this.firedAt;
  }
}

export default class Shot implements Model {
  programInfo: ProgramInfo;
  bufferInfo: BufferInfo;
  bullets: Array<Bullet>;

  constructor(ge: Engine) {
    this.programInfo = ge.initShader<ProgramInfo>(this);
    this.bufferInfo = ge.initBuffer<BufferInfo>(this);
    this.bullets = [];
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
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(100), gl.DYNAMIC_DRAW);

    return {
      vertex: vertexBuffer,
      instancePosition: instancePositionBuffer,
      index: indexBuffer,
      indexCount: indices.length,
    };
  }

  fire(origin: mat4, now: number) {
    this.bullets.push(new Bullet(origin, now));
  }

  update({dt, now}: Engine) {
    this.bullets.forEach((b) => b.update(dt));
    this.bullets = this.bullets.filter((b) => !b.expired(now));
  }

  render({gl, camera}: Engine) {
    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexColor, 4, gl.FLOAT, false, 0, 3 * 4);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instancePosition);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(this.bullets.map((b) => [...b.position]).flat()));
    gl.vertexAttribPointer(this.programInfo.attribute.instancePosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(this.programInfo.attribute.instancePosition, 1);

    gl.uniformMatrix4fv(this.programInfo.uniform.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.viewMatrix, false, camera.viewMatrix);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index);
    gl.drawElementsInstanced(gl.POINTS, this.bufferInfo.indexCount, gl.UNSIGNED_SHORT, 0, this.bullets.length);
  }
}
