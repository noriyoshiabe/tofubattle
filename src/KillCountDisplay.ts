import Engine from './Engine';
import Model from './Model';
import Tofu from './Tofu';
import KillCountDisplayRenderer from "./KillCountDisplayRenderer";

export default class KillCountDisplay extends Model {
  target: Tofu;
  _value: number = 0;
  trigger: boolean = false;
  _trigger: boolean = false;

  constructor(ge: Engine, target: Tofu) {
    super(ge);

    this.modelMatrix.translate([0, 1, 0]);
    this.target = target;

    this.rendererClass = KillCountDisplayRenderer;
  }

  set value(v: number) {
    this._value = v;
    this._trigger = true;
  }

  get value() {
    return this._value;
  }

  update(_: Engine) {
    if (this.trigger) {
      this.trigger = false;
    }

    if (this._trigger) {
      this.trigger = true;
      this._trigger = false;
    }
  }
}

