import { Vector3 } from "./Matrix";
import Engine from './Engine';
import Model from './Model';
import { PointCollider } from './Collider';
import Player from './Player';
import Stage from './Stage';
import Enemy from './Enemy';
import { PacketType, ShotPacket } from './Packet';
import { Setting } from "./Setting";
import type { SettingAttribute, SettingObserver } from "./Setting";
import ShotRenderer from './ShotRenderer';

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
  stage: Stage;
  bullets: Array<Bullet>;
  speed: number = 50;

  constructor(ge: Engine, stage: Stage) {
    super(ge);

    this.stage = stage;
    this.bullets = [];

    this.speed = this.ge.setting.shotSpeed;
    this.ge.setting.addObserver(this);

    this.rendererClass = ShotRenderer;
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

  render(_: Engine) {
  }
}
