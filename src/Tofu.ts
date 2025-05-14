import { mat4, vec3, glMatrix } from "gl-matrix";
import { loadShader } from './Util';
import vertShaderSrc from './Tofu.vert?raw';
import fragShaderSrc from './Tofu.frag?raw';
import Engine from './Engine';
import type { Model, Message } from './Engine';
import Shot from './Shot';
import { AABBCollider } from './Collider';
import Peer from './Peer';
import { PacketType, StatusPacket, StatusInquiryPacket } from './Packet';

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

type State = "alive" | "damage" | "dying" | "dead";
const State2Number: Record<State, number> = {
  "alive": 0,
  "damage": 1,
  "dying": 2,
  "dead": 3,
};
const Number2State: Record<string, State> = {
  "0": "alive",
  "1": "damage",
  "2": "dying",
  "3": "dead",
};

const LIFE_MAX = 100;

let programInfo: ProgramInfo | null = null;
let bufferInfo: BufferInfo | null = null;

abstract class TofuBase {
  ge: Engine;
  modelMatrix: mat4;
  normalMatrix: mat4;
  state: State = "alive";
  stateChangedAt: number = 0;
  life: number = LIFE_MAX;
  alpha: number = 1.0;
  collider: AABBCollider;
  lastPosition: vec3 = vec3.fromValues(0, 0.5, 0);

  constructor(ge: Engine) {
    this.ge = ge;
    this.modelMatrix = mat4.create();
    this.normalMatrix = mat4.create();

    mat4.translate(this.normalMatrix, this.normalMatrix, [5, 1, -5]);
    mat4.rotate(this.normalMatrix, this.normalMatrix, glMatrix.toRadian(10), [0, 1, 0]);

    this.collider = new AABBCollider(this, vec3.fromValues(0, 0.5, 0), 0.5);
    ge.registerCollider(this.collider);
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

  update({now}: Engine) {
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
    if (this.state == "dead") {
      return;
    }

    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexNormal, 3, gl.FLOAT, false, 0, 72 * 4);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexColor, 4, gl.FLOAT, false, 0, 72 * 4 * 2);

    gl.uniformMatrix4fv(this.programInfo.uniform.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.modelMatrix, false, this.modelMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.normalMatrix, false, this.normalMatrix);
    gl.uniform1i(this.programInfo.uniform.state, State2Number[this.state]);
    gl.uniform1f(this.programInfo.uniform.alpha, this.alpha);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index);
    gl.drawElements(gl.TRIANGLES, this.bufferInfo.indexCount, gl.UNSIGNED_SHORT, 0);
  }
}

export default class Tofu extends TofuBase implements Model {
  shot: Shot;
  healTime: number = 0;
  fireSequence: number = 0;
  enemyMap: Record<string, Enemy> = {};

  constructor(ge: Engine, shot: Shot) {
    super(ge);
    this.shot = shot;
  }

  damage() {
    if (this.state == "dead" || this.state == "dying") {
      return;
    }

    this.life -= 10;

    if (0 >= this.life) {
      this.state = "dying";
      this.stateChangedAt = this.ge.now;
    }
    else if (this.state == "alive") {
      this.state = "damage";
      this.stateChangedAt = this.ge.now;
    }

    this.ge.broadcast(StatusPacket.encode(this.modelMatrix, this.life, State2Number[this.state]));
  }

  raycastToFieldPlane(point: vec3) {
    //   Reffered to https://qiita.com/edo_m18/items/c8808f318f5abfa8af1e
    // x0 and m for arranged for orthographic.

    const n = vec3.fromValues(0, 1, 0);
    const x = vec3.fromValues(0, 0.5, 0);
    const h = vec3.dot(n, x);
    const x0 = vec3.add(vec3.create(), point, this.ge.camera.eye);
    const m = vec3.normalize(vec3.create(), vec3.inverse(vec3.create(), this.ge.camera.eye));

    return vec3.add(vec3.create(), x0, vec3.scale(vec3.create(), m, (h - vec3.dot(n, x0)) / vec3.dot(n, m)));
  }

  update({dt, now}: Engine) {
    super.update(this.ge);

    let needNotify = false;

    switch (this.state) {
    case "alive":
      this.healTime += dt;
      if (100 < this.healTime) {
        const prevLife = this.life;
        this.life++;
        this.life = Math.min(this.life, LIFE_MAX);
        this.healTime = this.healTime % 100;
        if (prevLife != this.life) {
          needNotify = true;
        }
      }
      break;
    case "damage":
      if (50 < now - this.stateChangedAt) {
        this.state = "alive";
        this.stateChangedAt = this.ge.now;
        needNotify = true;
      }
      break;
    case "dying":
      if (1500 < now - this.stateChangedAt) {
        this.state = "dead";
        this.stateChangedAt = this.ge.now;
        needNotify = true;
      }
      break;
    case "dead":
      if (1500 < now - this.stateChangedAt) {
        this.state = "alive";
        this.stateChangedAt = this.ge.now;
        this.life = LIFE_MAX;
        needNotify = true;
      }
      break;
    }

    let v = this.ge.controller.moveVectorForKeyboard;
    if (!vec3.equals(v, vec3.create())) {
      vec3.scale(v, v, dt / 100);
      mat4.translate(this.modelMatrix, this.modelMatrix, v);
      this.lastPosition = vec3.fromValues(this.modelMatrix[12], 0.5, this.modelMatrix[14]);
      needNotify = true;
    }

    if (this.ge.controller.touchCount) {
      const point = this.ge.camera.unproject(this.ge.controller.touchMovePoint);
      let position = this.raycastToFieldPlane(point);

      const maxDistance = 100 * (dt / 1000);
      if (maxDistance < vec3.distance(position, this.lastPosition)) {
        let v = vec3.sub(vec3.create(), position, this.lastPosition);
        vec3.normalize(v, v);
        vec3.add(position, this.lastPosition, vec3.scale(vec3.create(), v, maxDistance));
      }

      this.modelMatrix = mat4.fromTranslation(mat4.create(), position);
      this.modelMatrix[13] = 0; // Raycast intersects with y=0.5 coordinates, but the y in the transformation matrix shoud be zero
      this.lastPosition = position;

      needNotify = true;
    }

    if (this.state != "dead") {
      let willShot = false;

      let seq = this.ge.controller.keys["Space"];
      if (seq && seq != this.fireSequence) {
        this.fireSequence = seq;
        willShot = true;
      }

      seq = this.ge.controller.touches[0];
      if (seq && this.ge.controller.touchCount > 1 && seq != this.fireSequence) {
        this.fireSequence = seq;
        willShot = true;
      }

      if (willShot) {
        const point = this.ge.camera.unproject(this.ge.controller.touchShotPoint);
        const target = this.raycastToFieldPlane(point);
        this.shot.fire(this.lastPosition, target, now);
      }

      this.collider.transform = this.modelMatrix;
    }

    for (const evt of this.ge.networkEvents) {
      switch (evt.type) {
        case "PeerConnected":
          {
            const id = (evt.data as Peer).id;
            this.enemyMap[id] = new Enemy(this.ge, id);
          }
          break;
        case "PeerDisconnected":
          {
            const id = (evt.data as Peer).id;
            this.enemyMap[id].destroy();
            delete this.enemyMap[id];
          }
          break;
      }
    }

    const messages = this.ge.queryMessages(PacketType.Status);
    for (const m of messages) {
      const enemy = this.enemyMap[m.peer.id];
      if (enemy) {
        enemy.statusMessage = m;
      }
    }

    for (const id in this.enemyMap) {
      const enemy = this.enemyMap[id];
      enemy.update(this.ge);
      if (!enemy.statusReceived) {
        this.ge.unicast(id, StatusInquiryPacket.encode());
      }
    }

    if (this.ge.queryMessages(PacketType.StatusInquiry).length) {
      needNotify = true;
    };

    if (needNotify) {
      this.ge.broadcast(StatusPacket.encode(this.modelMatrix, this.life, State2Number[this.state]));
    }
  }

  render(ge: Engine) {
    super.render(ge);

    for (const id in this.enemyMap) {
      this.enemyMap[id].render(this.ge);
    }
  }
}

export class Enemy extends TofuBase implements Model {
  id: string;
  statusMessage: Message | null = null; 
  statusReceived: boolean = false;

  constructor(ge: Engine, id: string) {
    super(ge);
    this.id = id;
  }

  update(ge: Engine) {
    super.update(ge);

    if (this.statusMessage) {
      this.statusReceived = true;

      const [matrix, life, stateNumber] = StatusPacket.decode(this.statusMessage.data);
      this.modelMatrix = matrix;
      this.life = life;

      if (State2Number[this.state] != stateNumber) {
        this.state = Number2State[stateNumber];
        this.stateChangedAt = ge.now;
      }
    }

    this.statusMessage = null;

    this.collider.transform = this.modelMatrix;
  }

  destroy() {
    this.ge.unregisterCollider(this.collider);
  }

  render(ge: Engine) {
    if (!this.statusReceived) {
      return;
    }
    super.render(ge);
  }
}
