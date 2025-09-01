import { Vector3 } from "./Matrix";
import { Path3D } from "./Path";
import Model from "./Model";

export interface StageActor {
  position: Vector3;
  gravityV: number;
  reverseGravity?: boolean;
  clampBuffer: number;
  extra: Record<string, any>;
};

export type ClampTouch = {
  x: boolean;
  y: boolean;
  z: boolean;
};

export default abstract class Stage extends Model {
  abstract fieldPaths: Path3D[];
  abstract fieldHorizontalRadius: number;
  abstract clampPosition(actor: StageActor, p: Vector3): ClampTouch;
  abstract isOutOfStage(p: Vector3): boolean;
  abstract randomWalk(actor: StageActor): Vector3;
  abstract hasFallDown(): boolean;
  abstract distanceToFallDown(position: Vector3): number;

  tag: string = "Stage";
  yCoodinateForOutOfState: number = -10;

  fieldYOffset: number = 0;

  yOffsetAccordingToXZ(_: Vector3) {
    return 0;
  }

  applyGravity(actor: StageActor, p: Vector3) {
    if (actor.reverseGravity) {
      p.y += -actor.gravityV;
    } else {
      p.y += actor.gravityV;
    }

    actor.gravityV -= (this.ge.dt / 1000 * 5);

    const touched = this.clampPosition(actor, p);
    if (touched.y) {
      actor.gravityV = 0;
    }

    return p;
  }

  shouldBalletDisappear(p: Vector3) {
    return this.isOutOfStage(p);
  }
};
