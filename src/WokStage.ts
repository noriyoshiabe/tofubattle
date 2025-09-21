import { Vector3 } from "./Matrix";
import Engine from "./Engine";
import WokStageRenderer from "./WokStageRenderer"
import { Path3D, createCirclePath } from "./Path";
import Stage from "./Stage";
import type { StageActor } from "./Stage";
import Fire from "./Fire";
import Water from "./Water";
import Tofu from "./Tofu";
import { AbilityType } from "./Ability";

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

export default class WokStage extends Stage {
  fieldPaths: Path3D[] = [
    createCirclePath({ radius: Bounds.radius, segments: Bounds.segments, y: 0 }),
  ];
  fieldHorizontalRadius: number = Bounds.radius;

  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = WokStageRenderer;
    this.appendChild(new Fire(ge));
    this.appendChild(new Water(ge));
  }

  clampPosition(actor: StageActor, p: Vector3) {
    const prevX = p.x, prevY = p.y, prevZ = p.z;

    const pHorizontal = new Vector3([p.x, 0, p.z]);
    const horizontalDistanceFromCenter = pHorizontal.magnitude();

    const prevFrameY = actor.extra["WokStagePrevFrameY"] ?? p.y;

    if (Bounds.radius + actor.clampBuffer > horizontalDistanceFromCenter) {
      const minY = this.minYFromHorizontalDistanceFromCenterWithActor(horizontalDistanceFromCenter, actor);

      // A buffer to prevent incorrect falling by collide despite that the distance from the center is within the stage's radius.
      // If this value is set too high, or if minY is ignored, it becomes possible to crawl back up after falling.
      const buffer = actor.clampBuffer;

      if (minY - buffer < Math.max(p.y, prevFrameY)) {
        p.y = Math.max(p.y, minY + actor.clampBuffer);
        p.y = Math.min(p.y, Bounds.maxY - actor.clampBuffer);
      }
    } else {
      // For handles
      if (9 < p.x && p.x < 21 && -9 > p.z && p.z > -21) {
        const horizontalDistanceFromLeftHandleCenter = new Vector3(15, 0, -15).subtract([p.x, 0, p.z]).magnitude();
        if (2.4 < horizontalDistanceFromLeftHandleCenter && horizontalDistanceFromLeftHandleCenter < 5) {
          const horizontalDistanceFromJoint = p.clone().rotateY([0, 0, 0], -45).x - Bounds.radius;
          const minY = 5.5 + horizontalDistanceFromJoint * 0.3;
          if (minY < Math.max(p.y, prevFrameY)) {
            p.y = Math.max(p.y, minY + actor.clampBuffer);
            p.y = Math.min(p.y, Bounds.maxY - actor.clampBuffer);
          }
        }
      }
      if (-9 > p.x && p.x > -21 && 9 < p.z && p.z < 21) {
        const horizontalDistanceFromLeftHandleCenter = new Vector3(-15, 0, 15).subtract([p.x, 0, p.z]).magnitude();
        if (2.4 < horizontalDistanceFromLeftHandleCenter && horizontalDistanceFromLeftHandleCenter < 5) {
          const horizontalDistanceFromJoint = -p.clone().rotateY([0, 0, 0], -45).x - Bounds.radius;
          const minY = 5.5 + horizontalDistanceFromJoint * 0.3;
          if (minY < Math.max(p.y, prevFrameY)) {
            p.y = Math.max(p.y, minY + actor.clampBuffer);
            p.y = Math.min(p.y, Bounds.maxY - actor.clampBuffer);
          }
        }
      }
    }

    if (Bounds.radius + 8 < horizontalDistanceFromCenter) {
      pHorizontal.normalize().scale(Bounds.radius + 8);
      p.x = pHorizontal.x;
      p.z = pHorizontal.z;
    }

    actor.extra["WokStagePrevFrameY"] = p.y;

    return {
      x: prevX != p.x,
      y: prevY != p.y,
      z: prevZ != p.z,
    };
  }

  isOutOfStage(p: Vector3) {
    const pHorizontal = new Vector3([p.x, 0, p.z]);
    const horizontalMagnitude = pHorizontal.magnitude();
    return horizontalMagnitude > Bounds.radius + 10 || this.yCoodinateForOutOfStage > p.y;
  }

  shouldBalletDisappear(p: Vector3) {
    const pHorizontal = new Vector3([p.x, 0, p.z]);
    const horizontalMagnitude = pHorizontal.magnitude();
    if (Bounds.radius > horizontalMagnitude) {
      return p.y + 2.0 * (1 - Math.pow(horizontalMagnitude / Bounds.radius, 5)) < this.minYFromHorizontalDistanceFromCenter(horizontalMagnitude);
    } else {
      return horizontalMagnitude > Bounds.radius + 10 || this.yCoodinateForOutOfStage > p.y;
    }
  }

  yOffsetAccordingToXZ(p: Vector3) {
    const pHorizontal = new Vector3([p.x, 0, p.z]);
    const horizontalDistanceFromCenter = Math.min(pHorizontal.magnitude(), 20);
    return this.minYFromHorizontalDistanceFromCenter(horizontalDistanceFromCenter);
  }

  minYFromHorizontalDistanceFromCenter(distance: number) {
    return (1 - Math.sin(Math.acos(0.7 / 20 * distance))) * 20 * 0.92;
  }

  minYFromHorizontalDistanceFromCenterWithActor(distance: number, actor: StageActor) {
    if (actor instanceof Tofu && actor.ability.type == AbilityType.Shield && 10.0 >= distance) {
      return 1.051;
    } else {
      return this.minYFromHorizontalDistanceFromCenter(distance);
    }
  }

  randomWalk(actor: StageActor): Vector3 {
    return new Vector3(Bounds.radius * Math.random(), actor.clampBuffer, 0).rotateY([0, 0, 0], Math.random() * 360);
  }

  hasFallDown(): boolean {
    return true;
  }

  distanceToFallDown(position: Vector3): number {
    return Bounds.radius - new Vector3(position.x, 0, position.z).magnitude();
  }
}
