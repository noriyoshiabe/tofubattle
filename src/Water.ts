import Engine from "./Engine";
import Model from "./Model";
import WaterRenderer from "./WaterRenderer";

export default class Water extends Model {
  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = WaterRenderer;

    this.modelMatrix.translate([0, 1, 0]);
    this.modelMatrix.scale([10, 1, 10]);
  }
}
