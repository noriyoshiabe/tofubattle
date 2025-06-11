import { Vector3 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import Axis from "./Axis";
import StageRenderer from "./StageRenderer"

export default class Stage extends Model {
  minX: number = StageRenderer.minX;
  maxX: number = StageRenderer.maxX;
  minY: number = StageRenderer.minY;
  maxY: number = StageRenderer.maxY;
  minZ: number = StageRenderer.minZ;
  maxZ: number = StageRenderer.maxZ;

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

  update(ge: Engine) {
    super.update(ge);
  }

  render(ge: Engine) {
    super.render(ge);
  }
}
