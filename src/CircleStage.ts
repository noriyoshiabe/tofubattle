import { Vector3 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import Axis from "./Axis";
import CircleStageRenderer from "./CircleStageRenderer"
import { Path3D } from "./Path";
import type { Stage, StageActor } from "./Stage";

export const Bounds = {
  minY: 0,
  maxY: Infinity,
  radius: 20,
  segments: 32,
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

  return new Path3D(points, { smooth: false });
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
    const prevY = p.y;

    if (Bounds.radius + actor.clampBuffer > p.magnitude()) {
      p.y = Math.max(p.y, Bounds.minY + actor.clampBuffer);
      p.y = Math.min(p.y, Bounds.maxY - actor.clampBuffer);
    }

    return {
      x: false,
      y: prevY != p.y,
      z: false,
    };
  }

  isOutOfStage(p: Vector3) {
    return p.magnitude() > Bounds.radius + 10;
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
