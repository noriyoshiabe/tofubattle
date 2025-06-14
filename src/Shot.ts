import { Vector3 } from "./Matrix";
import Engine from './Engine';
import Model from './Model';
import { PointCollider } from './Collider';
import Player from './Player';
import Stage from './Stage';
import Enemy, { Enemies } from './Enemy';
import { PacketType, ShotPacket } from './Packet';
import { Setting } from "./Setting";
import type { SettingAttribute, SettingObserver } from "./Setting";
import ShotRenderer from './ShotRenderer';
import Server from "./Server";
import type { ServerObserver, Message } from "./Server";
import Peer from "./Peer";

class Bullet {
  position: Vector3;
  direction: Vector3;
  speed: number;
  shooterId: string;
  collider: PointCollider;

  constructor(from: Vector3, to: Vector3, speed: number, shooterId: string) {
    this.direction = to.clone().subtract(from).normalize();
    this.position = from.clone().add(this.direction);
    this.speed = speed;
    this.shooterId = shooterId;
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

export default class Shot extends Model implements SettingObserver, ServerObserver {
  srv: Server;
  stage: Stage;
  bullets: Array<Bullet>;
  speed: number = 50;

  constructor(ge: Engine, srv: Server, stage: Stage) {
    super(ge);

    this.srv = srv;
    this.srv.addObserver(this);

    this.stage = stage;
    this.bullets = [];

    this.speed = this.ge.setting.shotSpeed;
    this.ge.setting.addObserver(this);

    this.rendererClass = ShotRenderer;
  }

  destroy() {
    this.srv.removeObserver(this);
    this.ge.setting.removeObserver(this);
  }

  onSettingChange(setting: Setting, attribute: SettingAttribute) {
    switch (attribute) {
    case "shotSpeed":
      this.speed = setting.shotSpeed;
      break;
    }
  }

  fire(from: Vector3, to: Vector3, shooterId: string, speed: number = this.speed, options = {remote: false}) {
    const bullet = new Bullet(from, to, speed, shooterId);

    this.bullets.push(bullet);

    if (!options.remote) {
      this.srv.broadcast(ShotPacket.encode(from, to, speed));
    }
  }

  update({dt}: Engine) {
    this.bullets.forEach((b) => b.update(dt));

    this.bullets = this.bullets.filter((b) => !b.isOutOfStage(this.stage));

    const player = this.ge.queryModel(Player);
    this.bullets = this.bullets.filter((b) => {
      const collided = player.ready && player.state != "dead" && b.collider.collideTo(player.collider);
      if (collided) {
        const enemies = this.ge.queryModel(Enemies);
        const shooter = b.shooterId == player.id ? player : enemies.enemies[b.shooterId] ?? null;
        const length = b.lengthFromV(player.collider.transformedCenter)
        const damage = Math.ceil((1 - length) * 10);
        player.endamage(damage, shooter);
      }
      return !collided;
    });

    const enemies = this.ge.queryModels(Enemy);
    for (const enemy of enemies) {
      this.bullets = this.bullets.filter((b) => {
        const collided = enemy.ready && enemy.state != "dead" && b.collider.collideTo(enemy.collider);
        return !collided;
      });
    }
  }

  onServerPeerMessage(_srv: Server, peer: Peer, message: Message) {
    if (message.type == PacketType.Shot) {
      const {from, to, speed} = ShotPacket.decode(message.data);
      this.fire(from, to, peer.id, speed, {remote: true});
    }
  }
}
