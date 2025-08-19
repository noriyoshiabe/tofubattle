import { Matrix4, Vector3 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import KnifeRenderer from "./KnifeRenderer";
import { Bounds } from "./ManaitaStage";
import { PlaneCollider } from "./Collider";
import NPC from "./NPC";
import Player from "./Player";

export const BladeBounds: {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  points: Vector3[];
} = (() => {
  const minX = -10.5, maxX = 10.5, minY = 0, maxY = 5, minZ = 0, maxZ = 0;
  const points: Vector3[] = [
    [minX, minY, minZ],
    [minX, maxY, minZ],
    [maxX, maxY, minZ],
    [maxX, minY, minZ],
  ].map((p) => new Vector3(p[0], p[1], p[2]));

  return {
    minX, maxX, minY, maxY, minZ, maxZ,
    points,
  };
})();

export default class Knife extends Model {
  collider: PlaneCollider;

  constructor(ge: Engine) {
    super(ge);
    this.collider = new PlaneCollider(this, BladeBounds.points);
    this.rendererClass = KnifeRenderer;
  }

  update(ge: Engine) {
    const degree = this.degreeForClock(ge.ct);
    const z = this.zForClock(ge.ct);

    this.modelMatrix = Matrix4.fromTranslation([-50, 0, 0]).rotate(degree, [0, 0, 1]).translate([50, 0, z]);

    const elappsedDamageInterval = (m: Model) => {
      return 100 < ge.now - (m.extra["KnifeDamagedAt"] ?? 0);
    }

    const player = ge.queryModel(Player);
    if (player) {
      if (player.canCollide && elappsedDamageInterval(player) && this.collider.collideTo(player.collider)) {
        const damage = Math.ceil((1 - player.collider.velocity) * 15);
        player.endamage(damage, null);
        player.extra["KnifeDamagedAt"] = ge.now;
      }
    }

    ge.queryModels(NPC).forEach((npc) => {
      if (npc.canCollide && elappsedDamageInterval(npc) && this.collider.collideTo(npc.collider)) {
        const damage = Math.ceil((1 - npc.collider.velocity) * 15);
        npc.endamage(damage, null);
        npc.extra["KnifeDamagedAt"] = ge.now;
      }
    });
  }

  degreeForClock(ct: number) {
    const t = ct % 250;
    const r = t % 100 / 100;

    if (t < 100) {
      return 45 * r;
    } else if (t < 200) {
      return 45 - 45 * r;
    } else {
      return 0;
    }
  }

  zForClock(ct: number) {
    const t = ct % 8000;
    const r = t % 2000 / 2000;

    if (t < 2000) {
      return Bounds.maxZ * r
    } else if (t < 4000) {
      return Bounds.maxZ - Bounds.maxZ * r;
    } else if (t < 6000) {
      return Bounds.minZ * r;
    } else {
      return Bounds.minZ - Bounds.minZ * r;
    }
  }
}
