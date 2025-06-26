import { Vector3 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import Axis from "./Axis";
import CircleStageRenderer from "./CircleStageRenderer"
import { Path3D } from "./Path";
import Stage from "./Stage";
import type { StageActor } from "./Stage";

export const Bounds = {
  minY: 0,
  maxY: Infinity,
  radius: 20,
  segments: 64,
};

export function createCirclePath({
  radius,
  segments,
}: {
  radius: number,
  segments: number,
}) {
  const thetaStart = 0;
  const thetaLength = Math.PI * 2;

  const points: number[][] = [];

  for (let i = 0; i < segments; i++) {
    const u = i / segments;
    const theta = thetaStart + u * thetaLength;
    const x = - radius * Math.cos(theta);
    const z = radius * Math.sin(theta);
    points.push([x, 0, z]);
  }

  return new Path3D(points);
}

export default class CircleStage extends Model implements Stage {
  fieldPaths: Path3D[] = [
    createCirclePath({ radius: Bounds.radius, segments: Bounds.segments}),
  ];
  fieldHorizontalRadius: number = Bounds.radius;

  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = CircleStageRenderer;
    this.appendChild(new Axis(ge));
  }

  clampPosition(actor: StageActor, p: Vector3) {
    const prevX = p.x, prevY = p.y, prevZ = p.z;

    const pHorizontal = new Vector3([p.x, 0, p.z]);
    const horizontalDistanceFromCenter = pHorizontal.magnitude();

    const prevFrameY = actor.extra["CircleStagePrevFrameY"] ?? p.y;

    if (Bounds.minY < Math.max(p.y, prevFrameY) && Bounds.radius + actor.clampBuffer > horizontalDistanceFromCenter) {
      p.y = Math.max(p.y, Bounds.minY + actor.clampBuffer);
      p.y = Math.min(p.y, Bounds.maxY - actor.clampBuffer);
    }

    if (Bounds.radius + 10 < horizontalDistanceFromCenter) {
      pHorizontal.normalize().scale(Bounds.radius + 10);
      p.x = pHorizontal.x;
      p.z = pHorizontal.z;
    }

    actor.extra["CircleStagePrevFrameY"] = p.y;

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
