import "./InfoTip.scss";
import html from "./InfoTip.html?raw";
import { elementFromHTML } from './Util';
import Engine from './Engine';
import Model from './Model';
import Tofu from './Tofu';
import { nullAs, bindAttributes } from "./Util";

const tmpl = elementFromHTML<HTMLTemplateElement>(html);

export default class InfoTip extends Model {
  target: Tofu;
  el: HTMLElement;
  nicknameLabel = nullAs<HTMLElement>();
  lifeMeter = nullAs<HTMLMeterElement>();
  _nickname: string = "";
  _translate: string = "translate(0, 0)";
  _display: string = "none";
  _opacity: string = "0";
  _textShadow: string;
  _meterBackground: string;

  constructor(ge: Engine, target: Tofu) {
    super(ge);

    this.modelMatrix.translate([-0.8, 1.5, 0]);

    this.target = target;

    this.el = (tmpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
    this.ge.uiView.el.appendChild(this.el);

    bindAttributes(this, this.el);

    this._textShadow = this.textShadowForColor(this.target.hue);
    this._meterBackground = this.meterBackgroundForColor(this.target.hue);
  }

  set nickname(t: string) {
    this._nickname = t;
    this.nicknameLabel.innerText = t;
  }

  get nickname() {
    return this._nickname;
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

  update(_: Engine) {
    let point = this.ge.camera.project(this.position);

    const center = this.ge.camera.project(this.ge.camera.center);
    const v = point.clone().subtract(center);

    if (0.5 >= this.target.position.y) {
      const margin = 3;
      const xMax = this.ge.camera.screenWidth - this.el.clientWidth - margin;
      const yMax = this.ge.camera.screenHeight - this.el.clientHeight - margin;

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

    if (!this.target.ready) {
      this._display = "none";
      this._opacity = "0";
    }

    this._textShadow = this.textShadowForColor(this.target.hue);
    this._meterBackground = this.meterBackgroundForColor(this.target.hue);

    ////

    this.el.style.transform = this._translate;
    this.el.style.display = this._display;
    this.el.style.opacity = this._opacity;
    this.nicknameLabel.style.textShadow = this._textShadow;
    this.lifeMeter.value = this.target.life;
    this.lifeMeter.style.display = this._display;
    this.lifeMeter.style.setProperty("--meter-optimum-background", this._meterBackground);
  }

  render(_: Engine) {
  }
}
