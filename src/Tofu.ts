import { mat4, vec3, glMatrix } from "gl-matrix";
import { loadShader } from './Util';
import vertShaderSrc from './Tofu.vert?raw';
import fragShaderSrc from './Tofu.frag?raw';
import Engine from './Engine';
import type { Model } from './Engine';
import Shot from './Shot';
import { AABBCollider } from './Collider';

type ProgramInfo = {
  program: WebGLProgram;
  attribute: {
    vertexPosition: number;
    vertexNormal: number;
    vertexColor: number;
  };
  uniform: {
    projectionMatrix: WebGLUniformLocation | null;
    viewMatrix: WebGLUniformLocation | null;
    modelMatrix: WebGLUniformLocation | null;
    normalMatrix: WebGLUniformLocation | null;
    state: WebGLUniformLocation | null;
    alpha: WebGLUniformLocation | null;
  }
};

type BufferInfo = {
  vertex: WebGLBuffer;
  index: WebGLBuffer;
  indexCount: number;
};

type State = "alive" | "damage" | "dead";
const StateMap: Record<State, number> = {
  "alive": 0,
  "damage": 1,
  "dead": 2,
};

const LIFE_MAX = 100;

export default class Tofu implements Model {
  ge: Engine;
  programInfo: ProgramInfo;
  bufferInfo: BufferInfo;
  modelMatrix: mat4;
  normalMatrix: mat4;
  state: State;
  stateChangedAt: number;
  life: number;
  healTime: number;
  shot: Shot;
  fireSequence: number;
  collider: AABBCollider;

  constructor(ge: Engine, shot: Shot) {
    this.ge = ge;
    this.programInfo = ge.initShader<ProgramInfo>(this);
    this.bufferInfo = ge.initBuffer<BufferInfo>(this);
    this.modelMatrix = mat4.create();
    this.normalMatrix = mat4.create();

    mat4.translate(this.normalMatrix, this.normalMatrix, [5, 1, -5]);
    mat4.rotate(this.normalMatrix, this.normalMatrix, glMatrix.toRadian(10), [0, 1, 0]);

    this.state = "alive";
    this.stateChangedAt = 0;
    this.life = LIFE_MAX;
    this.healTime = 0;
    this.shot = shot;
    this.fireSequence = 0;
    this.collider = new AABBCollider(this, vec3.fromValues(0.5, 0.5, 0.5), 0.5);

    ge.registerCollider(this.collider);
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
        vertexNormal: gl.getAttribLocation(shaderProgram, "aVertexNormal"),
        vertexColor: gl.getAttribLocation(shaderProgram, "aVertexColor"),
      },
      uniform: {
        projectionMatrix: gl.getUniformLocation(shaderProgram, "uProjectionMatrix"),
        viewMatrix: gl.getUniformLocation(shaderProgram, "uViewMatrix"),
        modelMatrix: gl.getUniformLocation(shaderProgram, "uModelMatrix"),
        normalMatrix: gl.getUniformLocation(shaderProgram, "uNormalMatrix"),
        state: gl.getUniformLocation(shaderProgram, "uState"),
        alpha: gl.getUniformLocation(shaderProgram, "uAlpha"),
      },
    };

    Object.values(programInfo.attribute).forEach((r) => gl.enableVertexAttribArray(r));

    return programInfo;
  }

  initBuffer(gl: WebGL2RenderingContext): BufferInfo {
    const positions = [
      0.0, 0.0, 1.0, 1.0, 0.0, 1.0, 1.0, 1.0, 1.0, 0.0, 1.0, 1.0,
      0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0, 0.0, 0.0,
      0.0, 1.0, 0.0, 0.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.0,
      0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 1.0, 0.0, 0.0, 1.0,
      1.0, 0.0, 0.0, 1.0, 1.0, 0.0, 1.0, 1.0, 1.0, 1.0, 0.0, 1.0,
      0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0, 0.0,
    ];

    var vertexNormals = [
      0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0,
      0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0,
      0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0,
      0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0,
      1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0,
      -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0,
    ];
    
    const colors = new Array(24 * 4).fill(1.0);

    const vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions.concat(vertexNormals).concat(colors)), gl.STATIC_DRAW);

    const indices = [
      0, 1, 2, 0, 2, 3,
      4, 5, 6, 4, 6, 7,
      8, 9, 10, 8, 10, 11,
      12, 13, 14, 12, 14, 15,
      16, 17, 18, 16, 18, 19,
      20, 21, 22, 20, 22, 23,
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

  damage() {
    if (this.state == "dead") {
      return;
    }

    this.life -= 10;

    if (0 >= this.life) {
      this.state = "dead";
      this.stateChangedAt = this.ge.now;
    }
    else if (this.state == "alive") {
      this.state = "damage";
      this.stateChangedAt = this.ge.now;
    }
  }

  update({dt, now, keys, moveVectorForKeyboard}: Engine) {
    switch (this.state) {
    case "alive":
      this.healTime += dt;
      if (100 < this.healTime) {
        this.life++;
        this.life = Math.min(this.life, LIFE_MAX);
        this.healTime = this.healTime % 100;
      }
      break;
    case "damage":
      if (50 < now - this.stateChangedAt) {
        this.state = "alive";
        this.stateChangedAt = this.ge.now;
      }
      break;
    case "dead":
      if (3000 < now - this.stateChangedAt) {
        this.state = "alive";
        this.stateChangedAt = this.ge.now;
        this.life = LIFE_MAX;
        this.modelMatrix = mat4.create();
      }
      return;
    }

    let v = moveVectorForKeyboard;
    vec3.scale(v, v, dt / 100);
    mat4.translate(this.modelMatrix, this.modelMatrix, v);

    let seq = keys["Space"];
    if (seq && seq != this.fireSequence) {
      this.shot.fire(this.modelMatrix, now);
      this.fireSequence = seq;
    }

    this.collider.transform = this.modelMatrix;
  }

  render({gl, camera, now}: Engine) {
    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexNormal, 3, gl.FLOAT, false, 0, 72 * 4);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexColor, 4, gl.FLOAT, false, 0, 72 * 4 * 2);

    gl.uniformMatrix4fv(this.programInfo.uniform.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.modelMatrix, false, this.modelMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.normalMatrix, false, this.normalMatrix);
    gl.uniform1i(this.programInfo.uniform.state, StateMap[this.state]);

    if (this.state == "dead") {
      if (2000 > now - this.stateChangedAt) {
        const toggle = 100 > now % 200;
        gl.uniform1f(this.programInfo.uniform.alpha, toggle ? 1 : 0);
      } else {
        gl.uniform1f(this.programInfo.uniform.alpha, 0);
      }
    } else {
      gl.uniform1f(this.programInfo.uniform.alpha, (LIFE_MAX + this.life) / (LIFE_MAX * 2));
    }

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index);
    gl.drawElements(gl.TRIANGLES, this.bufferInfo.indexCount, gl.UNSIGNED_SHORT, 0);
  }
}
