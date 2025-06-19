import { Vector3 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import Axis from "./Axis";
import StageRenderer from "./StageRenderer"
import { Path3D } from "./Path";

export default class Stage extends Model {
  minX: number = StageRenderer.minX + 0.5;
  maxX: number = StageRenderer.maxX - 0.5;
  minY: number = 0.5;
  maxY: number = Infinity;
  minZ: number = StageRenderer.minZ + 0.5;
  maxZ: number = StageRenderer.maxZ - 0.5;

  fieldPaths: Path3D[] = [
    new Path3D([
      [StageRenderer.minX, 0, StageRenderer.minZ],
      [StageRenderer.minX, 0, StageRenderer.maxZ],
      [StageRenderer.maxX, 0, StageRenderer.maxZ],
      [StageRenderer.maxX, 0, StageRenderer.minZ],
    ]),
  ];

  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = StageRenderer;
    this.appendChild(new Axis(ge));
  }

  clampPosition(p: Vector3) {
    p.x = Math.max(p.x, this.minX);
    p.x = Math.min(p.x, this.maxX);
    p.y = Math.max(p.y, this.minY);
    p.y = Math.min(p.y, this.maxY);
    p.z = Math.max(p.z, this.minZ);
    p.z = Math.min(p.z, this.maxZ);
  }
}
