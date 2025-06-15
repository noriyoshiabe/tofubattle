import { Vector3 } from "./Matrix";
import Engine from './Engine';
import Model from './Model';
import { SphereCollider } from './Collider';
import ItemRenderer from './ItemRenderer';

type State = "up" | "down" | "bound" | "stop";

export default class Item extends Model {
  collider: SphereCollider;
  verticalV: number = 1;
  horizontalV: Vector3;
  state: State = "up";

  constructor(ge: Engine) {
    super(ge);

    this.collider = new SphereCollider(this, new Vector3(0, 0, 0), 0.5);
    this.rendererClass = ItemRenderer;

    this.modelMatrix.translate([0, 0.5, 0]);
    this.horizontalV = Vector3.random(10);
    this.horizontalV.y = 0;
  }

  update(ge: Engine) {
    if (this.state != "stop") {
      const v = new Vector3(0, this.verticalV, 0);
      v.add(this.horizontalV.clone().scale((ge.dt / 1000)));
      this.modelMatrix.translate(v);

      this.verticalV -= (ge.dt / 1000 * 5);

      if (this.state == "up" && 0 >= this.verticalV) {
        this.state = "down";
      }

      if (0.5 > this.modelMatrix[13]) {
        this.modelMatrix[13] = 0.5;

        if (this.state == "down") {
          this.verticalV = 0.5;
          this.state = "bound";
        } else {
          this.state = "stop";
        }
      }
    }
  }
}
