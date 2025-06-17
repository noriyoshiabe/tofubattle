import Engine from './Engine';
import { Matrix4 } from "./Matrix";
import type { RendererClass } from './Renderer';

export default abstract class Model {
  ge: Engine;
  modelMatrix: Matrix4 = new Matrix4();
  children: Model[] = [];
  parent: Model | null = null;
  rendererClass: RendererClass | null = null;
  tag: string = "";

  constructor(ge: Engine) {
    this.ge = ge;
  }

  appendChild(child: Model) {
    this.children.push(child);
    child.parent = this;
  }

  get position() {
    let position = this.modelMatrix.translation();
    if (this.parent) {
      position.transformMat4(this.parent.modelMatrix);
    } 
    return position;
  }

  get focusPoint() {
    return this.position;
  }

  update(_: Engine) {
  }

  destroy() {
  }
}
