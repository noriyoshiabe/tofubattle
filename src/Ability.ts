import Engine from './Engine';
import Model from './Model';
import AbilityRenderer from "./AbilityRenderer";

export const AbilityType = {
  None: 0,
  SpeedDown: 1,
  SpeedUp: 2,
  ShotGun: 3,
  Shield: 4,
  Magnum: 5,
} as const;
export type AbilityType = typeof AbilityType[keyof typeof AbilityType];

export default class Ability extends Model {
  type: AbilityType = AbilityType.None;
  timeLeft: number = 15000;
  obtained: boolean = false;
  question: boolean = false;
  boundV: number = 0;
  boundY: number = 0;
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
      this.obtained = false;
      this.boundV = 0.5;
      this.inBound = true;
    }

    if (this.inBound) {
      this.boundY += this.boundV;
      this.boundV -= (dt / 1000 * 5);

      if (0 >= this.boundY) {
        this.boundY = 0;
        this.inBound = false;
      }
    }

    if (0 < this.timeLeft) {
      const prevTimeLeftInSec = Math.ceil(this.timeLeft / 1000);
      this.timeLeft -= dt;
      if (0 >= this.timeLeft) {
        this.type = AbilityType.None;
        this.timeLeft = 0;
        this.syncTimeLeft = true;
      }
      const timeLeftInSec = Math.ceil(this.timeLeft / 1000);

      if (prevTimeLeftInSec != timeLeftInSec) {
        this.syncTimeLeft = true;
      }
    } else {
      this.syncTimeLeft = false;
    }
  }

  static timeLeftFor(_: number) {
    return 15000;
  }
}
