import Engine from "./Engine";
import { Matrix4 } from "./Matrix";
import type { RendererClass } from "./Renderer";
import type { Collidable } from "./Collider";

export default abstract class Model implements Collidable {
  ge: Engine;
  modelMatrix: Matrix4 = new Matrix4();
  children: Model[] = [];
  parent: Model | null = null;
  rendererClass: RendererClass | null = null;
  tag: string = "";
  extra: Record<string, any> = {};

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
      position.transformMat4(this.parent.worldMatrix);
    } 
    return position;
  }

  get focusPoint() {
    return this.position;
  }

  get worldMatrix(): Matrix4 {
    if (this.parent) {
      return this.modelMatrix.clone().multiply(this.parent.worldMatrix);
    } else {
      return this.modelMatrix;
    }
  }

  update(_: Engine) {
  }

  destroy() {
  }
}
