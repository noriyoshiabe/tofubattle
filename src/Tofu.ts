import { Vector3 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import { SphereCollider } from "./Collider";
import InfoTip from "./InfoTip";
import DamageDisplay from "./DamageDisplay";
import TofuRenderer from "./TofuRenderer";
import Ability from "./Ability";
import KillCountDisplay from "./KillCountDisplay";
import Ranking from "./Ranking";
import Stage from "./Stage";

export const TofuState = {
  Alive: 0,
  Damage: 1,
  Dying: 2,
  Dead: 3,
} as const;
export type TofuState = typeof TofuState[keyof typeof TofuState];

export const LIFE_MAX = 100;

export default abstract class Tofu extends Model {
  state: TofuState = TofuState.Dead;
  stateChangedAt: number = 0;
  life: number = LIFE_MAX;
  alpha: number = 0.0;
  collider: SphereCollider;
  hue: number = 0;
  info: InfoTip;
  damage: number = 0;
  damageDisplay: DamageDisplay;
  ready: boolean = false;
  ability: Ability;
  killCount: number = 0;
  killCountUpdatedAt: number = 0;
  killCountDisplay: KillCountDisplay;
  ranking: Ranking;
  tag: string = "Tofu";

  constructor(ge: Engine) {
    super(ge);

    this.collider = new SphereCollider(this, new Vector3(0, 0, 0), 1);

    this.info = new InfoTip(ge, this);
    this.appendChild(this.info);
    this.damageDisplay = new DamageDisplay(ge, this);
    this.appendChild(this.damageDisplay);
    this.killCountDisplay = new KillCountDisplay(ge, this);
    this.appendChild(this.killCountDisplay);
    this.ranking = new Ranking(ge, this);
    this.appendChild(this.ranking);

    this.ability = new Ability(ge);
    this.appendChild(this.ability);

    this.rendererClass = TofuRenderer;
  }

  get focusPoint() {
    let p = this.position;
    p.y = 0.5 + this.queryStage().yOffsetAccordingToXZ(p);
    return p;
  }

  queryStage() {
    return this.ge.queryModelByTag<Stage>("Stage");
  }

  get canCollide() {
    return this.ready && this.state != TofuState.Dead;
  }

  update({now}: Engine) {
    if (!this.ready) {
      this.alpha = 0.0;
    } else {
      switch (this.state) {
      case TofuState.Alive:
        this.alpha = 1.0;
        break;
      case TofuState.Damage:
        if (this.damage < 5) {
          this.alpha = 0.5;
        } else {
          this.alpha = 1.0
        }
        break;
      case TofuState.Dying:
        this.alpha = 100 > now % 200 ? 0.0 : 1.0;
        break;
      case TofuState.Dead:
        this.alpha = 0.0;
        break;
      }
    }
  }
}
