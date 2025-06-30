import { Vector3 } from "./Matrix";
import Engine from "./Engine";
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

export default class BowlStage extends Stage {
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

    const minY = this.minYFromHorizontalDistanceFromCenter(horizontalDistanceFromCenter);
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

  isOutOfStage(p: Vector3) {
    const pHorizontal = new Vector3([p.x, 0, p.z]);
    return pHorizontal.magnitude() > Bounds.radius + 10 || -10 > p.y;
  }

  yOffsetAccordingToXZ(p: Vector3) {
    const pHorizontal = new Vector3([p.x, 0, p.z]);
    const horizontalDistanceFromCenter = Math.min(pHorizontal.magnitude(), 20);
    return this.minYFromHorizontalDistanceFromCenter(horizontalDistanceFromCenter);
  }

  minYFromHorizontalDistanceFromCenter(distance: number) {
    return (1 - Math.sin(Math.acos(0.7 / 20 * distance))) * 20;
  }

  randomWalk(actor: StageActor): Vector3 {
    return new Vector3(Bounds.radius * Math.random(), actor.clampBuffer, 0).rotateY([0, 0, 0], Math.random() * 360);
  }

  hasFallDown(): boolean {
    return true;
  }

  distanceToFallDown(actor: StageActor): number {
    const position = actor.position;
    return Bounds.radius - new Vector3(position.x, 0, position.z).magnitude();
  }
}
