import { Vector3 } from "./Matrix";
import { loadShader } from './Util';
import vertShaderSrc from './Shot.vert?raw';
import fragShaderSrc from './Shot.frag?raw';
import Engine from './Engine';
import type { Model } from './Engine';
import { PointCollider } from './Collider';
import Player from './Player';
import Stage from './Stage';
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

const MAX_BULLET = 2048;

class Bullet {
  position: Vector3;
  direction: Vector3;
  speed: number;
  collider: PointCollider;

  constructor(from: Vector3, to: Vector3, speed: number) {
    this.direction = to.clone().subtract(from).normalize();
    this.position = from.clone().add(this.direction);
    this.speed = speed;
    this.collider = new PointCollider(this, this.position);
  }

  update(dt: number) {
    let v = this.direction.clone().scale(this.speed * dt / 1000);
    this.position.add(v);
  }

  isOutOfStage(stage: Stage) {
    const p = this.position;
    return p.x < stage.minX - 10 || stage.maxX + 10 < p.x ||
      p.z < stage.minZ - 10 || stage.maxZ + 10 < p.z;
  }

  lengthFromV(point: Vector3) {
    // Refer to http://www.sousakuba.com/Programming/gs_dot_line_distance.html
    //   In this class, direction for L is normalized.
    let a = this.position;
    let b = a.clone().add(this.direction);
    let ab = b.subtract(a);
    let p = point;
    let ap = p.clone().subtract(a);
    return ab.cross(ap).magnitude();
  }
}

export default class Shot implements Model {
  ge: Engine;
  stage: Stage;
  programInfo: ProgramInfo;
  bufferInfo: BufferInfo;
  bullets: Array<Bullet>;
  speed: number = 50;

  constructor(ge: Engine, stage: Stage) {
    this.ge = ge;
    this.stage = stage;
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

  fire(from: Vector3, to: Vector3, speed: number = this.speed, options = {remote: false}) {
    const bullet = new Bullet(from, to, speed);

    this.bullets.push(bullet);
    this.ge.registerCollider(bullet.collider);

    if (!options.remote) {
      this.ge.broadcast(ShotPacket.encode(from, to, speed));
    }
  }

  update({dt}: Engine) {
    this.ge.queryMessages(PacketType.Shot).forEach((m) => {
      const {from, to, speed} = ShotPacket.decode(m.data);
      this.fire(from, to, speed, {remote: true});
    });

    this.bullets.forEach((b) => b.update(dt));

    this.bullets = this.bullets.filter((b) => {
      const isOutOfStage = b.isOutOfStage(this.stage);
      if (isOutOfStage) {
        this.ge.unregisterCollider(b.collider);
      }
      return !isOutOfStage;
    });

    const playerColliders = this.ge.queryrColliders(Player);
    for (const pc of playerColliders) {
      const player = (pc.target as Player);
      this.bullets = this.bullets.filter((b) => {
        const collided = player.state != "dead" && b.collider.collideTo(pc);
        if (collided) {
          const length = b.lengthFromV(player.collider.transformedCenter)
          const damage = Math.ceil((1 - length) * 5) + 5;
          player.damage(damage);
          this.ge.unregisterCollider(b.collider);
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
