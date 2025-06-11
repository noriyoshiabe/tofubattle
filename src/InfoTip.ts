import Engine from './Engine';
import Model from './Model';
import Tofu from './Tofu';
import InfoTipRenderer from "./InfoTipRenderer";

export default class InfoTip extends Model {
  target: Tofu;
  nickname: string = "";

  constructor(ge: Engine, target: Tofu) {
    super(ge);

    this.modelMatrix.translate([-0.8, 1.5, 0]);
    this.target = target;

    this.rendererClass = InfoTipRenderer;
  }

  destroy() {
  }

  update(_: Engine) {
  }

  render(_: Engine) {
  }
}
