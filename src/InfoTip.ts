import "./InfoTip.scss";
import html from "./InfoTip.html?raw";
import { elementFromHTML } from './Util';
import { Vector3 } from "./Matrix";
import Engine from './Engine';
import type { Model } from './Engine';
import Tofu from './Tofu';

const tmpl = elementFromHTML<HTMLTemplateElement>(html);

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

    this.el = (tmpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
    this.ge.uiView.el.appendChild(this.el);

    this.nameLabel = this.el.querySelector(".nameLabel") as HTMLElement;
    this.lifeMeter = this.el.querySelector(".lifeMeter") as HTMLMeterElement;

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
    let worldPoint = this.target.modelMatrix.translation();
    let offset = new Vector3(-0.8, 2, 0);
    offset.rotateY([0, 0, 0], camera.rotation);
    worldPoint.add(offset);
    let point = this.ge.camera.project(worldPoint);

    const center = this.ge.camera.project(this.ge.camera.center.clone().subtract(this.ge.camera.offset));
    const v = point.clone().subtract(center);

    const margin = 3;
    const xMax = this.ge.gl.canvas.width - this.el.clientWidth - margin;
    const yMax = this.ge.gl.canvas.height - this.el.clientHeight - margin;

    if (point.x < margin) {
      point.x = margin;
      point.y = center.y - v.y * (center.x - margin) / v.x;
    }
    if (xMax < point.x) {
      point.x = xMax;
      point.y = center.y + v.y * (xMax - center.x) / v.x;
    }
    if (point.y < margin) {
      point.x = center.x - v.x * (center.y - margin) / v.y;
      point.y = margin;
    }
    if (yMax < point.y) {
      point.x = center.x + v.x * (yMax - center.y) / v.y;
      point.y = yMax;
    }

    this._translate = `translate(${point.x}px, ${point.y}px)`;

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
