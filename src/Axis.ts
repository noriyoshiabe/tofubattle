import Engine from "./Engine";
import Model from "./Model";
import AxisRenderer from "./AxisRenderer";

export default class Axis extends Model {
  liftXZ: boolean;

  constructor(ge: Engine, { liftXZ }: { liftXZ: boolean; } = { liftXZ: false }) {
    super(ge);
    this.rendererClass = AxisRenderer;
    this.liftXZ = liftXZ;
  }
}
