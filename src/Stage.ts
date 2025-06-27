import { Vector3 } from "./Matrix";
import { Path3D } from "./Path";
import Model from "./Model";

export interface StageActor {
  gravityV: number;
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
  abstract adjustFieldPosition(p: Vector3): Vector3;
  abstract isOutOfStage(p: Vector3): boolean;
  abstract applyGravity(actor: StageActor, p: Vector3): Vector3;
};
