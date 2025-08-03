import Engine from "./Engine";
import Model from "./Model";
import AbilityRenderer from "./AbilityRenderer";

export const AbilityType = {
  None: 0,
  SpeedDown: 1,
  SpeedUp: 2,
  ShotGun: 3,
  Shield: 4,
  Magnum: 5,
  AutoRecovery: 6,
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
  sync: boolean = false;

  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = AbilityRenderer;
  }

  resetTimeLeft() {
    this.timeLeft = Ability.timeLeftFor(this.type);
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

    this.sync = false;

    const prevType = this.type;
    const prevTimeLeftInSec = Math.ceil(this.timeLeft / 1000);

    if (0 < this.timeLeft) {
      this.timeLeft -= dt;
    } else {
      this.type = AbilityType.None;
      this.timeLeft = 0;
    }

    const timeLeftInSec = Math.ceil(this.timeLeft / 1000);

    if (prevType != this.type || prevTimeLeftInSec != timeLeftInSec) {
      this.sync = true;
    }
  }

  static timeLeftFor(_: number) {
    return 15000;
  }
}
