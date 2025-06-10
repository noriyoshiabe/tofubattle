import { Vector3 } from "./Matrix";
import vertShaderSrc from './Shot.vert?raw';
import fragShaderSrc from './Shot.frag?raw';
import Engine from './Engine';
import Model from './Model';
import type { BufferInfo, ProgramInfo } from './Model';
import { PointCollider } from './Collider';
import Player from './Player';
import Stage from './Stage';
import Enemy from './Enemy';
import { PacketType, ShotPacket } from './Packet';
import { Setting } from "./Setting";
import type { SettingAttribute, SettingObserver } from "./Setting";

const Attributes = [
  "vertexPosition",
  "vertexColor",
  "instancePosition",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectionMatrix",
  "viewMatrix",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position" | "color";
type InstanceAttr = "position";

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

export default class Shot extends Model implements SettingObserver {
  programInfo: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr, InstanceAttr>;
  stage: Stage;
  bullets: Array<Bullet>;
  speed: number = 50;

  constructor(ge: Engine, stage: Stage) {
    super(ge);

    this.programInfo = this.initShader<Attribute, Uniform>({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.bufferInfo = this.initBuffer<VertexAttr, InstanceAttr>({
      vertex: {
        position: [
          0.0, 0.0, 0.0,
        ],
        color: [
          1.0, 1.0, 0.0, 1.0,
        ],
      },
      index: [
        0
      ],
      instance: {
        position: new Array(MAX_BULLET * 3),
      }
    });

    this.stage = stage;
    this.bullets = [];

    this.speed = this.ge.setting.shotSpeed;
    this.ge.setting.addObserver(this);
  }

  onSettingChange(setting: Setting, attribute: SettingAttribute) {
    switch (attribute) {
    case "shotSpeed":
      this.speed = setting.shotSpeed;
      break;
    }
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
        const collided = player.ready && player.state != "dead" && b.collider.collideTo(pc);
        if (collided) {
          const length = b.lengthFromV(player.collider.transformedCenter)
          const damage = Math.ceil((1 - length) * 10);
          player.endamage(damage);
          this.ge.unregisterCollider(b.collider);
        }
        return !collided;
      });
    }

    const enemyColliders = this.ge.queryrColliders(Enemy);
    for (const ec of enemyColliders) {
      const enemy = (ec.target as Enemy);
      this.bullets = this.bullets.filter((b) => {
        const collided = enemy.ready && enemy.state != "dead" && b.collider.collideTo(ec);
        if (collided) {
          this.ge.unregisterCollider(b.collider);
        }
        return !collided;
      });
    }
  }

  render({gl, camera}: Engine) {
    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex.buffer);

    gl.enableVertexAttribArray(this.programInfo.attributes.vertexPosition);
    gl.vertexAttribPointer(this.programInfo.attributes.vertexPosition, 3, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.position);

    gl.enableVertexAttribArray(this.programInfo.attributes.vertexColor);
    gl.vertexAttribPointer(this.programInfo.attributes.vertexColor, 4, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.color);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instance.buffer);

    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(this.bullets.slice(0, MAX_BULLET).map((b) => [...b.position]).flat()));
    gl.enableVertexAttribArray(this.programInfo.attributes.instancePosition);
    gl.vertexAttribPointer(this.programInfo.attributes.instancePosition, 3, gl.FLOAT, false, 0, this.bufferInfo.instance.offset.position);
    gl.vertexAttribDivisor(this.programInfo.attributes.instancePosition, 1);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.viewMatrix, false, camera.viewMatrix);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index.buffer);
    gl.drawElementsInstanced(gl.POINTS, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0, Math.min(this.bullets.length, MAX_BULLET));
  }
}
