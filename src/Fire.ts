import Engine from "./Engine";
import Model from "./Model";
import FireRenderer from "./FireRenderer";

export default class Fire extends Model {
  constructor(ge: Engine, index: number = 0) {
    super(ge);
    this.rendererClass = FireRenderer;

    this.modelMatrix.rotate(index * 10, [0, 1, 0]);
    this.modelMatrix.translate([0, 0, -15]);
    this.modelMatrix.rotate(-45, [1, 0, 0]);
    this.modelMatrix.scale([1.3, 7, 1]);

    if (index == 0) {
      for (let i = 1; i < 36; i++) {
        this.appendChild(new Fire(ge, i));
      }
    }
  }
}
