import { mat4, vec3, vec2, glMatrix } from "gl-matrix";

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
  _opacity: string = "1";
  _textShadow: string;

  constructor(ge: Engine, target: Tofu) {
    this.ge = ge;
    this.target = target;

    const container = document.querySelector("#ui-view")!;
    this.el = document.createElement("span");
    this.el.className = "name-label";
    container.appendChild(this.el);

    this._textShadow = this.textShadowForColor(this.target.hue);
  }

  set text(t: string) {
    this._text = t;
    this.el.innerText = t;
  }

  get text() {
    return this._text;
  }

  textShadowForColor(c: number) {
    if (c == 0) {
      return "0 0 2px hsl(0deg 0% 40%), 0 0 2px hsl(0deg 0% 40%)";
    } else {
      return `0 0 2px hsl(${c}deg 100% 40%), 0 0 2px hsl(${c}deg 100% 40%)`;
    }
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

    const center = this.ge.camera.project(vec3.subtract(vec3.create(), this.ge.camera.center, this.ge.camera.offset));
    const v = vec2.subtract(vec2.create(), point, center);

    const margin = 3;
    const xMax = this.ge.gl.canvas.width - this.el.clientWidth - margin;
    const yMax = this.ge.gl.canvas.height - this.el.clientHeight - margin;

    if (point[0] < margin) {
      point[0] = margin;
      point[1] = center[1] - v[1] * (center[0] - margin) / v[0];
    }
    if (xMax < point[0]) {
      point[0] = xMax;
      point[1] = center[1] + v[1] * (xMax - center[0]) / v[0];
    }
    if (point[1] < margin) {
      point[0] = center[0] - v[0] * (center[1] - margin) / v[1];
      point[1] = margin;
    }
    if (yMax < point[1]) {
      point[0] = center[0] + v[0] * (yMax - center[1]) / v[1];
      point[1] = yMax;
    }

    this._translate = `translate(${point[0]}px, ${point[1]}px)`;

    switch (this.target.state) {
    case "dead":
      this._display = "none";
      this._opacity = "1";
      break;
    case "dying":
      this._display = "initial";
      this._opacity = String(this.target.alpha);
      break;
    default:
      this._display = "initial";
      this._opacity = "1";
      break;
    }

    this._textShadow = this.textShadowForColor(this.target.hue);
  }

  render(_: Engine) {
    this.el.style.transform = this._translate;
    this.el.style.display = this._display;
    this.el.style.opacity = this._opacity;
    this.el.style.textShadow = this._textShadow;
  }
}
