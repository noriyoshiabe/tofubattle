import Engine from "./Engine";
import Model from "./Model";
import KnifeRenderer from "./KnifeRenderer";
import gltf from "./assets/Knife.glb";

export { gltf };

export default class Knife extends Model {
  constructor(ge: Engine) {
    super(ge);
    this.rendererClass = KnifeRenderer;
  }
}
