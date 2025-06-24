import { Vector3 } from "./Matrix";
import Engine from './Engine';
import Model from './Model';
import AbilityRenderer from "./AbilityRenderer";

export const AbilityType = {
  None: 0,
  SpeedDown: 1,
  SpeedUp: 2,
  ShotGun: 3,
} as const;

export type AbilityType = typeof AbilityType;

export default class Ability extends Model {
  type: number = AbilityType.None;
  timeLeft: number = 15000;
  obtained: boolean = false;
  question: boolean = false;
  verticalV: number = 0;
  originalY: number = 0;
  inBound: boolean = false;
  syncTimeLeft: boolean = false;

  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = AbilityRenderer;
  }

  resetTimeLeft() {
    this.timeLeft = Ability.timeLeftFor(this.type);;
  }

  update({dt}: Engine) {
    if (this.obtained) {
      this.verticalV = 0.5;
      this.originalY = this.modelMatrix[13];
      this.obtained = false;
      this.inBound = true;
    }

    if (this.inBound) {
      const v = new Vector3(0, this.verticalV, 0);
      this.modelMatrix.translate(v);
      this.verticalV -= (dt / 1000 * 5);

      if (this.originalY > this.modelMatrix[13]) {
        this.modelMatrix[13] = this.originalY;
        this.inBound = false;
      }
    }

    if (0 < this.timeLeft) {
      const prevTimeLeftInSec = Math.ceil(this.timeLeft / 1000);
      this.timeLeft -= dt;
      if (0 >= this.timeLeft) {
        this.type = AbilityType.None;
        this.timeLeft = 0;
      }
      const timeLeftInSec = Math.ceil(this.timeLeft / 1000);

      this.syncTimeLeft = prevTimeLeftInSec != timeLeftInSec;
    } else {
      this.syncTimeLeft = false;
    }
  }

  static timeLeftFor(_: number) {
    return 15000;
  }
}
