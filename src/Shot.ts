import { Vector3, Matrix4 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import { PointCollider } from "./Collider";
import type { Collidable } from "./Collider";
import Player from "./Player";
import Stage from "./Stage";
import Enemy, { Enemies } from "./Enemy";
import { PacketType, ShotPacket } from "./Packet";
import ShotRenderer from "./ShotRenderer";
import Server from "./Server";
import type { ServerObserver, Message } from "./Server";
import Peer from "./Peer";
import Tofu from "./Tofu";
import NPC from "./NPC";

export const BulletType = {
  Normal: 0,
  Magnum: 1,
};
export type BulletType = typeof BulletType[keyof typeof BulletType];

const identity = new Matrix4();

class Bullet implements Collidable {
  position: Vector3;
  modelMatrix: Matrix4 = identity;
  direction: Vector3;
  speed: number;
  type: BulletType;
  shooterId: string;
  collider: PointCollider;

  constructor(from: Vector3, to: Vector3, speed: number, type: BulletType, shooterId: string) {
    this.direction = to.clone().subtract(from).normalize();
    this.position = from.clone().add(this.direction);
    this.speed = speed;
    this.type = type;
    this.shooterId = shooterId;
    this.collider = new PointCollider(this, this.position);
  }

  update(dt: number) {
    let v = this.direction.clone().scale(this.speed * dt / 1000);
    this.position.add(v);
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

export default class Shot extends Model implements ServerObserver {
  srv: Server;
  bullets: Array<Bullet>;

  constructor(ge: Engine, srv: Server) {
    super(ge);

    this.srv = srv;
    this.srv.addObserver(this);

    this.bullets = [];

    this.rendererClass = ShotRenderer;
  }

  destroy() {
    this.srv.removeObserver(this);
  }

  fire(from: Vector3, to: Vector3, shooterId: string, speed: number, bulletType: BulletType, options = {remote: false}) {
    const bullet = new Bullet(from, to, speed, bulletType, shooterId);

    this.bullets.push(bullet);

    if (!options.remote) {
      this.srv.broadcast(ShotPacket.encode(from, to, speed, bulletType));
    }
  }

  update(ge: Engine) {
    const { dt } = ge;
    this.bullets.forEach((b) => b.update(dt));

    const stage = this.ge.queryModelByTag<Stage>("Stage");
    this.bullets = this.bullets.filter((b) => !stage.shouldBalletDisappear(b.position));

    const lazy = {
      _player: null as Player | null,
      _enemies: null as Record<string, Enemy | undefined> | null,
      _npcs: null as Record<string, NPC> | null,

      get player() {
        return this._player ||= ge.queryModel(Player) as Player | undefined ?? null;
      },
      get enemies() {
        return this._enemies ||= (ge.queryModel(Enemies) as Enemies | undefined)?.enemies ?? {};
      },
      get npcs() {
        return this._npcs ||= ge.queryModels(NPC).reduce((h, npc) => {
          h[npc.id] = npc;
          return h;
        }, {} as Record<string, NPC>);
      },
    };

    const targets = this.ge.queryModelsByTag<Tofu>("Tofu");

    this.bullets = this.bullets.filter((b) => {
      for (const target of targets) {
        const collided = target.canCollide && b.collider.collideTo(target.collider);
        if (collided) {
          let shooter;

          if (b.shooterId == lazy.player?.id) {
            shooter = lazy.player;
          } else if (lazy.enemies[b.shooterId]) {
            shooter = lazy.enemies[b.shooterId];
          } else if (lazy.npcs[b.shooterId]) {
            shooter = lazy.npcs[b.shooterId];
          }

          if (target instanceof Player) {
            const length = b.lengthFromV(target.collider.transformedCenter)
            const damage = Math.ceil((1 - length) * (b.type == BulletType.Magnum ? 15 : 10));
            target.endamage(damage, shooter ?? null);
          }
          return false;
        }
      }
      return true;
    });
  }

  onServerPeerMessage(_srv: Server, peer: Peer, message: Message) {
    if (message.type == PacketType.Shot) {
      const { from, to, speed, bulletType } = ShotPacket.decode(message.data);
      this.fire(from, to, peer.id, speed, bulletType, {remote: true});
    }
  }
}
