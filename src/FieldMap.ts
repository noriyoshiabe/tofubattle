import Engine from './Engine';
import Model from './Model';
import type { Stage } from './Stage';
import FieldMapRenderer from "./FieldMapRenderer";

export default class FieldMap extends Model {
  stage: Stage;

  constructor(ge: Engine, stage: Stage) {
    super(ge);
    this.stage = stage;
    this.rendererClass = FieldMapRenderer;
  }
}
