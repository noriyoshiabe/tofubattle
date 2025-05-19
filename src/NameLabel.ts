import { mat4, vec3, glMatrix } from "gl-matrix";

import Engine from './Engine';
import type { Model } from './Engine';
import Tofu from './Tofu';

export default class NameLabel implements Model {
  ge: Engine;
  target: Tofu;
  el: HTMLElement;
  _text: string = "";
  _translate: string = "translate(0, 0)";
  _display: string = "initial";

  constructor(ge: Engine, target: Tofu) {
    this.ge = ge;
    this.target = target;

    const container = document.querySelector("#ui-view")!;
    this.el = document.createElement("span");
    this.el.className = "name-label";
    container.appendChild(this.el);
  }

  set text(t: string) {
    this._text = t;
    this.el.innerText = t;
  }

  get text() {
    return this._text;
  }

  destroy() {
    this.el.remove();
  }

  update({camera}: Engine) {
    let m = mat4.copy(mat4.create(), this.target.modelMatrix);
    let offset = vec3.fromValues(-0.8, 2, 0);
    vec3.rotateY(offset, offset, vec3.create(), glMatrix.toRadian(camera.rotation));
    m[12] += offset[0];
    m[13] += offset[1];
    m[14] += offset[2];
    const worldPoint = mat4.getTranslation(vec3.create(), m);
    let point = this.ge.camera.project(worldPoint);
    this._translate = `translate(${point[0]}px, ${point[1]}px)`;
    this._display = this.target.state != "dead" ? "initial" : "none";
  }

  render(_: Engine) {
    this.el.style.transform = this._translate;
    this.el.style.display = this._display;
  }
}
