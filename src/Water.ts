import Engine from "./Engine";
import Model from "./Model";
import WaterRenderer from "./WaterRenderer";
import { Matrix4, Vector3 } from "./Matrix";
import { PlaneCollider } from "./Collider";
import NPC from "./NPC";
import Player from "./Player";

export default class Water extends Model {
  modelMatrixSteam: Matrix4;
  collider: PlaneCollider;

  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = WaterRenderer;

    this.modelMatrix.translate([0, 1.05, 0]);
    this.modelMatrix.scale([10, 1, 10]);

    this.modelMatrixSteam = new Matrix4();
    this.modelMatrixSteam.translate([0, 3, 0]);
    this.modelMatrixSteam.rotate(45, [0, 1, 0]);
    this.modelMatrixSteam.scale([12, 1, 16]);

    this.collider = new PlaneCollider({
      modelMatrix: new Matrix4().translate([0, 0.55, 0]).scale([10, 1, 10]),
    }, [
      [-1,  0, -1],
      [-1,  0,  1],
      [ 1,  0,  1],
      [ 1,  0, -1],
    ].map((p) => new Vector3(p[0], p[1], p[2])));
  }

  update(ge: Engine) {
    const elappsedDamageInterval = (m: Model) => {
      return 300 < ge.now - (m.extra["WaterDamagedAt"] ?? 0);
    }

    [ge.queryModel(Player), ...ge.queryModels(NPC)].filter(Boolean).forEach((playerOrNpc) => {
      if (playerOrNpc.canCollide && elappsedDamageInterval(playerOrNpc) && this.collider.collideTo(playerOrNpc.collider)) {
        if (!playerOrNpc.extra["WaterTouched"]) {
          playerOrNpc.extra["WaterTouched"] = true;
          return;
        }
        delete playerOrNpc.extra["WaterTouched"];

        const damage = playerOrNpc.collider.velocity < 0.3 ? 10 : Math.ceil((1 - (playerOrNpc.collider.velocity - 0.3)) * 10);
        playerOrNpc.endamage(damage, null);
        playerOrNpc.extra["WaterDamagedAt"] = ge.now;
        playerOrNpc.extra["ByDamagedWater"] = true;

        if (damage == 10) {
          playerOrNpc.gravityV = 0.7;
        }
      }
    });
  }
}
