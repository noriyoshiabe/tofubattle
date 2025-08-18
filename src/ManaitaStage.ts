import { Vector3, Vector2, Matrix4 } from "./Matrix";
import Engine from "./Engine";
import Axis from "./Axis";
import ManaitaStageRenderer from "./ManaitaStageRenderer";
import { Path3D } from "./Path";
import Stage from "./Stage";
import type { StageActor } from "./Stage";
import Knife from "./Knife";

export const Bounds: {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  rotateAngle: number;
  rotateMatrix: Matrix4;
  inverseRotateMatrix: Matrix4;
} = (() => {
  const minX = -14, maxX = 14, minY = 0, maxY = Infinity, minZ = -20, maxZ = 20;

  const rad = new Vector2(maxX, minZ).angle(new Vector2(maxX, minX));
  const rotateAngle = -rad * 180 / Math.PI;
  const rotateMatrix = Matrix4.fromRotation(rotateAngle, [0, 1, 0]);
  const inverseRotateMatrix = rotateMatrix.clone().invert();

  return {
    minX, maxX, minY, maxY, minZ, maxZ,
    rotateAngle,
    rotateMatrix,
    inverseRotateMatrix,
  };
})();

export default class ManaitaStage extends Stage {
  fieldPaths: Path3D[] = [
    new Path3D([
      [Bounds.minX, 0, Bounds.minZ],
      [Bounds.minX, 0, Bounds.maxZ],
      [Bounds.maxX, 0, Bounds.maxZ],
      [Bounds.maxX, 0, Bounds.minZ],
    ]),
  ];
  fieldHorizontalRadius: number = new Vector3(Bounds.minX, 0, Bounds.minZ).magnitude();
  fieldYOffset: number = -3;

  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = ManaitaStageRenderer;
    this.appendChild(new Axis(ge));
    this.appendChild(new Knife(ge));

    this.fieldPaths[0].points.forEach((p) => p.transformMat4(Bounds.rotateMatrix));
  }

  clampPosition(actor: StageActor, p: Vector3) {
    const prevX = p.x, prevY = p.y, prevZ = p.z;

    const prevFrameY = actor.extra["ManaitaStagePrevFrameY"] ?? p.y;

    if (Bounds.minY < Math.max(p.y, prevFrameY) && 0 <= this.distanceToFallDown(actor.position) + actor.clampBuffer) {
      p.y = Math.max(p.y, Bounds.minY + actor.clampBuffer);
      p.y = Math.min(p.y, Bounds.maxY - actor.clampBuffer);
    }

    const pHorizontal = new Vector3([p.x, 0, p.z]);
    const horizontalDistanceFromCenter = pHorizontal.magnitude();

    if (this.fieldHorizontalRadius + 8 < horizontalDistanceFromCenter) {
      pHorizontal.normalize().scale(this.fieldHorizontalRadius + 8);
      p.x = pHorizontal.x;
      p.z = pHorizontal.z;
    }

    actor.extra["ManaitaStagePrevFrameY"] = p.y;

    return {
      x: prevX != p.x,
      y: prevY != p.y,
      z: prevZ != p.z,
    };
  }

  isOutOfStage(p: Vector3) {
    return p.x < Bounds.minX - 10 || Bounds.maxX + 10 < p.x ||
      p.z < Bounds.minZ - 10 || Bounds.maxZ + 10 < p.z || -10 > p.y;
  }

  randomWalk(actor: StageActor): Vector3 {
    return new Vector3(
      (Bounds.maxX - Bounds.minX) * Math.random() + Bounds.minX,
      actor.clampBuffer,
      (Bounds.maxZ - Bounds.minZ) * Math.random() + Bounds.minZ,
    );
  }

  hasFallDown(): boolean {
    return true;
  }

  distanceToFallDown(position: Vector3): number {
    const p = position.clone().transformMat4(Bounds.inverseRotateMatrix);

    return Math.min(
      p.x - Bounds.minX,
      Bounds.maxX - p.x,
      p.z - Bounds.minZ,
      Bounds.maxZ - p.z,
    );
  }
}
