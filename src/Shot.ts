import { vec3 } from "gl-matrix";
import { loadShader } from './Util';
import vertShaderSrc from './Shot.vert?raw';
import fragShaderSrc from './Shot.frag?raw';
import Engine from './Engine';
import type { Model } from './Engine';
import { PointCollider } from './Collider';
import Player from './Player';
import Enemy from './Enemy';
import { PacketType, ShotPacket } from './Packet';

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

const MAX_BULLET = 1024;

class Bullet {
  position: vec3;
  direction: vec3;
  firedAt: number;
  collider: PointCollider;

  constructor(from: vec3, to: vec3, now: number) {
    this.direction = vec3.normalize(vec3.create(), vec3.sub(vec3.create(), to, from));
    this.position = vec3.add(vec3.create(), from, this.direction);
    this.firedAt = now;
    this.collider = new PointCollider(this, this.position);
  }

  update(dt: number) {
    let v = vec3.scale(vec3.create(), this.direction, 50 * dt / 1000);
    vec3.add(this.position, this.position, v);
  }

  expired(now: number) {
    return 1500 < now - this.firedAt;
  }
}

export default class Shot implements Model {
  ge: Engine;
  programInfo: ProgramInfo;
  bufferInfo: BufferInfo;
  bullets: Array<Bullet>;

  constructor(ge: Engine) {
    this.ge = ge;
    this.programInfo = this.initShader(ge.gl);
    this.bufferInfo = this.initBuffer(ge.gl);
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
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(MAX_BULLET * 3), gl.DYNAMIC_DRAW);

    return {
      vertex: vertexBuffer,
      instancePosition: instancePositionBuffer,
      index: indexBuffer,
      indexCount: indices.length,
    };
  }

  fire(from: vec3, to: vec3, now: number, options = {remote: false}) {
    const bullet = new Bullet(from, to, now);

    this.bullets.push(bullet);
    this.ge.registerCollider(bullet.collider);

    if (!options.remote) {
      this.ge.broadcast(ShotPacket.encode(from, to));
    }
  }

  update({dt, now}: Engine) {
    this.ge.queryMessages(PacketType.Shot).forEach((m) => {
      const [from, to] = ShotPacket.decode(m.data)
      this.fire(from, to, now, {remote: true});
    });

    this.bullets.forEach((b) => b.update(dt));

    this.bullets = this.bullets.filter((b) => {
      const expired = b.expired(now);
      if (expired) {
        this.ge.unregisterCollider(b.collider);
      }
      return !expired;
    });

    const playerColliders = this.ge.queryrColliders(Player);
    for (const pc of playerColliders) {
      const player = (pc.target as Player);
      this.bullets = this.bullets.filter((b) => {
        const collided = player.state != "dead" && b.collider.collideTo(pc);
        if (collided) {
          this.ge.unregisterCollider(b.collider);
          player.damage();
        }
        return !collided;
      });
    }

    const enemyColliders = this.ge.queryrColliders(Enemy);
    for (const ec of enemyColliders) {
      const enemy = (ec.target as Enemy);
      this.bullets = this.bullets.filter((b) => {
        const collided = enemy.state != "dead" && b.collider.collideTo(ec);
        if (collided) {
          this.ge.unregisterCollider(b.collider);
        }
        return !collided;
      });
    }
  }

  render({gl, camera}: Engine) {
    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribPointer(this.programInfo.attribute.vertexColor, 4, gl.FLOAT, false, 0, 3 * 4);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instancePosition);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(this.bullets.slice(0, MAX_BULLET).map((b) => [...b.position]).flat()));
    gl.vertexAttribPointer(this.programInfo.attribute.instancePosition, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(this.programInfo.attribute.instancePosition, 1);

    gl.uniformMatrix4fv(this.programInfo.uniform.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniform.viewMatrix, false, camera.viewMatrix);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index);
    gl.drawElementsInstanced(gl.POINTS, this.bufferInfo.indexCount, gl.UNSIGNED_SHORT, 0, Math.min(this.bullets.length, MAX_BULLET));
  }
}
