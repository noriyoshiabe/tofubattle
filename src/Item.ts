import { Vector3 } from "./Matrix";
import Engine from './Engine';
import Model from './Model';
import { SphereCollider } from './Collider';
import ItemRenderer from './ItemRenderer';

export default class Item extends Model {
  collider: SphereCollider;

  constructor(ge: Engine) {
    super(ge);
    this.collider = new SphereCollider(this, new Vector3(0, 0, 0), 0.5);
    this.rendererClass = ItemRenderer;
  }
}
