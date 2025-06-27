import { Vector3 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import Axis from "./Axis";
import BowlStageRenderer from "./BowlStageRenderer"
import { Path3D, createCirclePath } from "./Path";
import Stage from "./Stage";
import type { StageActor } from "./Stage";

export const Bounds = {
  minY: 0,
  maxY: Infinity,
  radius: 20,
  segments: 64,
  yFromRadius: [...Array(21)].map((_, r) => {
    const y = (1 - Math.sin(Math.acos(0.7 / 20 * r))) * 20;
    return { r, y };
  }).reduce((h, o) => h.set(o.r, o.y), new Map<number, number>),
};

export default class BowlStage extends Model implements Stage {
  fieldPaths: Path3D[] = [
    createCirclePath({ radius: Bounds.radius, segments: Bounds.segments, y: 0 }),
  ];
  fieldHorizontalRadius: number = Bounds.radius;

  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = BowlStageRenderer;
    this.appendChild(new Axis(ge));
  }

  clampPosition(actor: StageActor, p: Vector3) {
    const prevX = p.x, prevY = p.y, prevZ = p.z;

    const pHorizontal = new Vector3([p.x, 0, p.z]);
    const horizontalDistanceFromCenter = pHorizontal.magnitude();

    const prevFrameY = actor.extra["BowlStagePrevFrameY"] ?? p.y;

    const minY = (1 - Math.sin(Math.acos(0.7 / 20 * horizontalDistanceFromCenter))) * 20;
    if (minY < Math.max(p.y, prevFrameY) && Bounds.radius + actor.clampBuffer > horizontalDistanceFromCenter) {
      p.y = Math.max(p.y, minY + actor.clampBuffer);
      p.y = Math.min(p.y, Bounds.maxY - actor.clampBuffer);
    }

    if (Bounds.radius + 8 < horizontalDistanceFromCenter) {
      pHorizontal.normalize().scale(Bounds.radius + 8);
      p.x = pHorizontal.x;
      p.z = pHorizontal.z;
    }

    actor.extra["BowlStagePrevFrameY"] = p.y;

    return {
      x: prevX != p.x,
      y: prevY != p.y,
      z: prevZ != p.z,
    };
  }

  adjustFieldPosition(p: Vector3) {
    const pHorizontal = new Vector3([p.x, 0, p.z]);
    const horizontalDistanceFromCenter = Math.min(pHorizontal.magnitude(), 20);
    p.y -= (1 - Math.sin(Math.acos(0.7 / 20 * horizontalDistanceFromCenter))) * 20;
    return p;
  }

  isOutOfStage(p: Vector3) {
    const pHorizontal = new Vector3([p.x, 0, p.z]);
    return pHorizontal.magnitude() > Bounds.radius + 10 || -10 > p.y;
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
