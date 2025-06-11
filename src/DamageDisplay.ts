import Engine from './Engine';
import Model from './Model';
import Tofu from './Tofu';
import DamageDisplayRenderer from "./DamageDisplayRenderer";

export default class DamageDisplay extends Model {
  target: Tofu;
  _value: number = 0;
  trigger: boolean = false;
  _trigger: boolean = false;

  constructor(ge: Engine, target: Tofu) {
    super(ge);

    this.modelMatrix.translate([0, -0.5, 0]);
    this.target = target;

    this.rendererClass = DamageDisplayRenderer;
  }

  set value(v: number) {
    this._value = v;
    this._trigger = true;
  }

  get value() {
    return this._value;
  }

  damageColor(v: number) {
    if (v < 10) {
      return "rgb(255, 255, 255)";
    } else {
      return "rgb(255, 0, 0)";
    }
  }

  damageShadow(v: number) {
    if (v < 10) {
      return "0 0 2px rgb(0, 0, 0), 0 0 2px rgb(0, 0, 0)";
    } else {
      return "0 0 2px rgb(255, 255, 255), 0 0 2px rgb(255, 255, 255)";
    }
  }

  destroy() {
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

  render(_: Engine) {
  }
}
