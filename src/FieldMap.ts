import Engine from './Engine';
import Model from './Model';
import FieldMapRenderer from "./FieldMapRenderer";

export default class FieldMap extends Model {
  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = FieldMapRenderer;
  }
}
