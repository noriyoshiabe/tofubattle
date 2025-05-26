import "./InfoTip.css";
import { mat4, vec3, vec2, glMatrix } from "gl-matrix";
import Engine from './Engine';
import type { Model } from './Engine';
import Tofu from './Tofu';

export default class InfoTip implements Model {
  ge: Engine;
  target: Tofu;
  el: HTMLElement;
  nameLabel: HTMLElement;
  lifeMeter: HTMLMeterElement;
  hidden: boolean = false;
  _name: string = "";
  _translate: string = "translate(0, 0)";
  _display: string = "initial";
  _opacity: string = "1";
  _textShadow: string;
  _meterBackground: string;

  constructor(ge: Engine, target: Tofu) {
    this.ge = ge;
    this.target = target;

    const container = document.querySelector("#ui-view")!;

    this.el = document.createElement("span");
    this.el.className = "info-tip";
    container.appendChild(this.el);

    this.nameLabel = document.createElement("span");
    this.nameLabel.className = "name-label";
    this.el.appendChild(this.nameLabel);

    this.lifeMeter = document.createElement("meter");
    this.lifeMeter.className = "life-meter";
    this.lifeMeter.low = 0;
    this.lifeMeter.max = 100;
    this.el.appendChild(this.lifeMeter);

    this._textShadow = this.textShadowForColor(this.target.hue);
    this._meterBackground = this.meterBackgroundForColor(this.target.hue);
  }

  set name(t: string) {
    this._name = t;
    this.nameLabel.innerText = t;
  }

  get name() {
    return this._name;
  }

  textShadowForColor(c: number) {
    if (c == 0) {
      return "0 0 2px hsl(0deg 0% 40%), 0 0 2px hsl(0deg 0% 40%)";
    } else {
      return `0 0 2px hsl(${c}deg 100% 40%), 0 0 2px hsl(${c}deg 100% 40%)`;
    }
  }

  meterBackgroundForColor(c: number) {
    if (c == 0) {
      return "hsl(135deg 100% 75%)";
    } else {
      return `hsl(${c}deg 100% 75%)`;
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

    if (this.hidden) {
      this._display = "none";
    }

    this._textShadow = this.textShadowForColor(this.target.hue);
    this._meterBackground = this.meterBackgroundForColor(this.target.hue);
  }

  render(_: Engine) {
    this.el.style.transform = this._translate;
    this.el.style.display = this._display;
    this.el.style.opacity = this._opacity;
    this.nameLabel.style.textShadow = this._textShadow;
    this.lifeMeter.value = this.target.life;
    this.lifeMeter.style.display = this._display;
    this.lifeMeter.style.setProperty("--meter-optimum-background", this._meterBackground);
  }
}
