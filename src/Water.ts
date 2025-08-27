import Engine from "./Engine";
import Model from "./Model";
import WaterRenderer from "./WaterRenderer";
import { Matrix4 } from "./Matrix";

export default class Water extends Model {
  modelMatrixSteam: Matrix4;

  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = WaterRenderer;

    this.modelMatrix.translate([0, 1.05, 0]);
    this.modelMatrix.scale([10, 1, 10]);

    this.modelMatrixSteam = new Matrix4();
    this.modelMatrixSteam.translate([0, 3, 0]);
    this.modelMatrixSteam.rotate(45, [0, 1, 0]);
    this.modelMatrixSteam.scale([12, 1, 16]);
  }
}
