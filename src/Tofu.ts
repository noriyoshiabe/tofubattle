import { mat4, vec3, glMatrix } from "gl-matrix";
import { loadShader } from './Util';
import vertShaderSrc from './Tofu.vert?raw';
import fragShaderSrc from './Tofu.frag?raw';
import Engine from './Engine';
import { SphereCollider } from './Collider';
import NameLabel from './NameLabel';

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
    hue: WebGLUniformLocation | null;
  }
};

type BufferInfo = {
  vertex: WebGLBuffer;
  index: WebGLBuffer;
  indexCount: number;
};

type State = "alive" | "damage" | "dying" | "dead";
export const State2Number: Record<State, number> = {
  "alive": 0,
  "damage": 1,
  "dying": 2,
  "dead": 3,
};
export const Number2State: Record<string, State> = {
  "0": "alive",
  "1": "damage",
  "2": "dying",
  "3": "dead",
};

export const LIFE_MAX = 100;

let programInfo: ProgramInfo | null = null;
let bufferInfo: BufferInfo | null = null;

export default abstract class Tofu {
  ge: Engine;
  modelMatrix: mat4;
  normalMatrix: mat4;
  state: State = "alive";
  stateChangedAt: number = 0;
  life: number = LIFE_MAX;
  alpha: number = 1.0;
  collider: SphereCollider;
  lastPosition: vec3 = vec3.fromValues(0, 0.5, 0);
  name: NameLabel;
  hue: number = 0;

  constructor(ge: Engine) {
    this.ge = ge;
    this.modelMatrix = mat4.create();
    this.normalMatrix = mat4.create();

    mat4.translate(this.normalMatrix, this.normalMatrix, [5, 1, -5]);
    mat4.rotate(this.normalMatrix, this.normalMatrix, glMatrix.toRadian(10), [0, 1, 0]);

    this.collider = new SphereCollider(this, vec3.fromValues(0, 0.5, 0), 1);
    ge.registerCollider(this.collider);

    this.name = new NameLabel(ge, this);
  }

  get programInfo(): ProgramInfo {
    return programInfo ||= this.initShader(this.ge.gl);
  }

  get bufferInfo(): BufferInfo {
    return bufferInfo ||= this.initBuffer(this.ge.gl);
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
        hue: gl.getUniformLocation(shaderProgram, "uHue"),
      },
    };

    Object.values(programInfo.attribute).forEach((r) => gl.enableVertexAttribArray(r));

    return programInfo;
  }

  initBuffer(gl: WebGL2RenderingContext): BufferInfo {
    const positions = [
      -0.5, 0.0,  0.5,  0.5, 0.0,  0.5,  0.5, 1.0,  0.5, -0.5, 1.0,  0.5,
      -0.5, 0.0, -0.5, -0.5, 1.0, -0.5,  0.5, 1.0, -0.5,  0.5, 0.0, -0.5,
      -0.5, 1.0, -0.5, -0.5, 1.0,  0.5,  0.5, 1.0,  0.5,  0.5, 1.0, -0.5,
      -0.5, 0.0, -0.5,  0.5, 0.0, -0.5,  0.5, 0.0,  0.5, -0.5, 0.0,  0.5,
       0.5, 0.0, -0.5,  0.5, 1.0, -0.5,  0.5, 1.0,  0.5,  0.5, 0.0,  0.5,
      -0.5, 0.0, -0.5, -0.5, 0.0,  0.5, -0.5, 1.0,  0.5, -0.5, 1.0, -0.5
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

  get position() {
    const m = this.modelMatrix;
    return vec3.fromValues(m[12], m[13], m[14]);
  }

  update({now}: Engine) {
    this.name.update(this.ge);

    switch (this.state) {
    case "alive":
      this.alpha = (LIFE_MAX + this.life) / (LIFE_MAX * 2);
      break;
    case "damage":
      this.alpha = 1.0
      break;
    case "dying":
      this.alpha = 100 > now % 200 ? 1.0 : 0.0;
      break;
    case "dead":
      this.alpha = 0.0;
      break;
    }
  }

  render({gl, camera}: Engine) {
    this.name.render(this.ge);

    if (this.state == "dead") {
      return;
    }

    // For camera rotation.
    // Not to change orientation of view for game object.
    const m = mat4.rotate(mat4.create(), this.modelMatrix, glMatrix.toRadian(camera.rotation), [0, 1, 0]);

    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexNormal, 3, gl.FLOAT, false, 0, 72 * 4);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexColor, 4, gl.FLOAT, false, 0, 72 * 4 * 2);

    gl.uniformMatrix4fv(this.programInfo.uniform.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.modelMatrix, false, m);
    gl.uniformMatrix4fv(this.programInfo.uniform.normalMatrix, false, this.normalMatrix);
    gl.uniform1i(this.programInfo.uniform.state, State2Number[this.state]);
    gl.uniform1f(this.programInfo.uniform.alpha, this.alpha);
    gl.uniform1i(this.programInfo.uniform.hue, this.hue);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index);
    gl.drawElements(gl.TRIANGLES, this.bufferInfo.indexCount, gl.UNSIGNED_SHORT, 0);
  }
}
