import { Vector3 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import Axis from "./Axis";
import StageRenderer from "./StageRenderer"
import { Path3D } from "./Path";

export interface StageActor {
  gravityV: number;
  clampBuffer: number;
};

export const Bounds = {
  minX: -20,
  maxX: 20,
  minY: 0,
  maxY: Infinity,
  minZ: -20,
  maxZ: 20,
};

export default class Stage extends Model {
  fieldPaths: Path3D[] = [
    new Path3D([
      [Bounds.minX, 0, Bounds.minZ],
      [Bounds.minX, 0, Bounds.maxZ],
      [Bounds.maxX, 0, Bounds.maxZ],
      [Bounds.maxX, 0, Bounds.minZ],
    ]),
  ];

  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = StageRenderer;
    this.appendChild(new Axis(ge));
  }

  clampPosition(actor: StageActor, p: Vector3) {
    const prevX = p.x, prevY = p.y, prevZ = p.z;

    p.x = Math.max(p.x, Bounds.minX + actor.clampBuffer);
    p.x = Math.min(p.x, Bounds.maxX - actor.clampBuffer);
    p.y = Math.max(p.y, Bounds.minY + actor.clampBuffer);
    p.y = Math.min(p.y, Bounds.maxY - actor.clampBuffer);
    p.z = Math.max(p.z, Bounds.minZ + actor.clampBuffer);
    p.z = Math.min(p.z, Bounds.maxZ - actor.clampBuffer);

    return {
      x: prevX != p.x,
      y: prevY != p.y,
      z: prevZ != p.z,
    };
  }

  isOutOfStage(p: Vector3) {
    return p.x < Bounds.minX - 10 || Bounds.maxX + 10 < p.x ||
      p.z < Bounds.minZ - 10 || Bounds.maxZ + 10 < p.z;
  }

  applyGravity(actor: StageActor, p: Vector3) {
    p.y += actor.gravityV;

    actor.gravityV -= (this.ge.dt / 1000 * 5);

    const touched = this.clampPosition(actor, p);
    if (touched.y) {
      actor.gravityV = 0;
    }

    return p;
  }
}
