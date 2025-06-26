import { Vector3 } from "./Matrix";
import { Path3D } from "./Path";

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

export interface Stage {
  fieldPaths: Path3D[];
  fieldHorizontalRadius: number;
  clampPosition(actor: StageActor, p: Vector3): ClampTouch;
  isOutOfStage(p: Vector3): boolean;
  applyGravity(actor: StageActor, p: Vector3): Vector3;
};
