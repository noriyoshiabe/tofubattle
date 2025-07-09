import { Matrix4, Vector3 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import KnifeRenderer from "./KnifeRenderer";
import { Bounds } from "./BoardStage";
import { PlaneCollider } from "./Collider";
import NPC from "./NPC";
import Player from "./Player";
import gltf from "./assets/Knife.glb";

export { gltf };

export default class Knife extends Model {
  degree: number = 0;
  degreeDirection: number = +1;
  z: number = 0;
  zDirection: number = +1;
  collider: PlaneCollider;

  constructor(ge: Engine) {
    super(ge);

    const points: Vector3[] = [
      [-10.5, 0, 0],
      [-10.5, 5, 0],
      [ 10.5, 5, 0],
      [ 10.5, 0, 0],
    ].map((p) => new Vector3(p[0], p[1], p[2]));

    this.collider = new PlaneCollider(this, points);

    this.rendererClass = KnifeRenderer;
  }

  update(ge: Engine) {
    this.degree += ge.dt / 100 * 45 * this.degreeDirection;

    if (45 <= this.degree) {
      this.degree = 45;
      this.degreeDirection = -1;
    }

    if (0 >= this.degree) {
      this.degree = 0;
      this.degreeDirection = +1;
    }

    this.z += ge.dt / 1000 * 10 * this.zDirection;

    if (Bounds.maxZ <= this.z) {
      this.z = Bounds.maxZ;
      this.zDirection = -1;
    }
    if (Bounds.minZ >= this.z) {
      this.z = Bounds.minZ;
      this.zDirection = +1;
    }

    this.modelMatrix = Matrix4.fromTranslation([-50, 0, 0]).rotate(this.degree, [0, 0, 1]).translate([50, 0, this.z]);
    this.collider.transform = this.modelMatrix;

    const player = ge.queryModel(Player);
    if (player) {
      if (player.canCollide && this.collider.collideTo(player.collider)) {
        const damage = Math.ceil((1 - player.collider.velocity) * 15);
        player.endamage(damage, null);
      }
    }

    ge.queryModels(NPC).forEach((npc) => {
      if (npc.canCollide && this.collider.collideTo(npc.collider)) {
        const damage = Math.ceil((1 - npc.collider.velocity) * 15);
        npc.endamage(damage, null);
      }
    });
  }
}
