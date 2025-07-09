import { Matrix4 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import KnifeRenderer from "./KnifeRenderer";
import { Bounds } from "./BoardStage";
import gltf from "./assets/Knife.glb";

export { gltf };

export default class Knife extends Model {
  degree: number = 0;
  degreeDirection: number = +1;
  z: number = 0;
  zDirection: number = +1;

  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = KnifeRenderer;
  }

  update(ge: Engine) {
    this.degree += ge.dt / 100 * 45 * this.degreeDirection;

    if (45 <= this.degree) {
      this.degree = 45;
      this.degreeDirection = -1;
    }

    if (0 >= this.degree) {
      this.degree = 0;
      this.degreeDirection = +1;
    }

    this.z += ge.dt / 1000 * 10 * this.zDirection;

    if (Bounds.maxZ <= this.z) {
      this.z = Bounds.maxZ;
      this.zDirection = -1;
    }
    if (Bounds.minZ >= this.z) {
      this.z = Bounds.minZ;
      this.zDirection = +1;
    }

    this.modelMatrix = Matrix4.fromTranslation([-50, 0, 0]).rotate(this.degree, [0, 0, 1]).translate([50, 0, this.z]);
  }
}
