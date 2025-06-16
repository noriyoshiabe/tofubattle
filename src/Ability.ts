import Engine from './Engine';
import Model from './Model';
import Tofu from './Tofu';
import AbilityRenderer from "./AbilityRenderer";

export const AbilityType = {
  None: 0,
  SpeedDown: 1,
  SpeedUp: 2,
  ShotGun: 3,
} as const;

export type AbilityType = typeof AbilityType;

export default class Ability extends Model {
  target: Tofu;
  type: number = AbilityType.None;
  timeLeft: number = 0;
  obtained: boolean = false;

  constructor(ge: Engine, target: Tofu) {
    super(ge);

    this.modelMatrix.translate([0, 0.75, 0]);
    this.target = target;

    this.rendererClass = AbilityRenderer;
  }

  decrementTimeLeft(dt: number): boolean {
    if (0 >= this.timeLeft) {
      return false;
    }

    const prevTimeLeftInSec = Math.ceil(this.timeLeft / 1000);
    this.timeLeft -= dt;
    if (0 >= this.timeLeft) {
      this.type = AbilityType.None;
      this.timeLeft = 0;
    }
    const timeLeftInSec = Math.ceil(this.timeLeft / 1000);

    return prevTimeLeftInSec != timeLeftInSec;
  }

  resetTimeLeft() {
    switch (this.type) {
    case AbilityType.SpeedDown:
    case AbilityType.SpeedUp:
      this.timeLeft = 10000;
      break;
    default:
      this.timeLeft = 0;
      break;
    }
  }
}
