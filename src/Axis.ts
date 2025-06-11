import Engine from "./Engine";
import Model from "./Model";
import AxisRenderer from "./AxisRenderer";

export default class Axis extends Model {
  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = AxisRenderer;
  }

  update(_: Engine) {
  }

  render(_: Engine) {
  }
}
