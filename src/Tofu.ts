import { Vector3, Matrix4 } from "./Matrix";
import Engine from './Engine';
import Model from './Model';
import { SphereCollider } from './Collider';
import InfoTip from './InfoTip';
import DamageDisplay from './DamageDisplay';
import TofuRenderer from './TofuRenderer';

export type State = "alive" | "damage" | "dying" | "dead";
export const State2Number: Record<State, number> = {
  "alive": 0,
  "damage": 1,
  "dying": 2,
  "dead": 3,
};
export const Number2State: Record<string, State> = {
  "0": "alive",
  "1": "damage",
  "2": "dying",
  "3": "dead",
};

export const LIFE_MAX = 100;

export default abstract class Tofu extends Model {
  normalMatrix: Matrix4;
  state: State = "alive";
  stateChangedAt: number = 0;
  life: number = LIFE_MAX;
  alpha: number = 0.0;
  collider: SphereCollider;
  hue: number = 0;
  info: InfoTip;
  damage: number = 0;
  damageDisplay: DamageDisplay;
  ready: boolean = false;

  constructor(ge: Engine) {
    super(ge);

    this.normalMatrix = new Matrix4();
    this.normalMatrix.translate([5, 1, -5]);
    this.normalMatrix.rotate(10, [0, 1, 0]);

    this.collider = new SphereCollider(this, new Vector3(0, 0, 0), 1);

    this.info = new InfoTip(ge, this);
    this.appendChild(this.info);
    this.damageDisplay = new DamageDisplay(ge, this);
    this.appendChild(this.damageDisplay);

    this.rendererClass = TofuRenderer;
  }

  get focusPoint() {
    let p = this.position;
    p.y = 0.5;
    return p;
  }

  update({now}: Engine) {
    if (!this.ready) {
      this.alpha = 0.0;
    } else {
      switch (this.state) {
      case "alive":
        this.alpha = 1.0;
        break;
      case "damage":
        if (this.damage < 5) {
          this.alpha = 0.5;
        } else {
          this.alpha = 1.0
        }
        break;
      case "dying":
        this.alpha = 100 > now % 200 ? 1.0 : 0.0;
        break;
      case "dead":
        this.alpha = 0.0;
        break;
      }
    }
  }
}
