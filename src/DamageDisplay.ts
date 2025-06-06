import "./DamageDisplay.scss";
import html from "./DamageDisplay.html?raw";
import { elementFromHTML } from './Util';
import Engine from './Engine';
import Model from './Model';
import Tofu from './Tofu';

const tmpl = elementFromHTML<HTMLTemplateElement>(html);

export default class DamageDisplay extends Model {
  target: Tofu;
  el: HTMLElement;
  damage: HTMLElement;
  scream: HTMLElement;
  hidden: boolean = false;
  _value: number = 0;
  _translate: string = "translate(0, 0)";
  _display: string = "initial";
  _damageColor: string;
  _damageShadow: string;
  _trigger: boolean = false;

  constructor(ge: Engine, target: Tofu) {
    super(ge);

    this.modelMatrix.translate([0, -0.5, 0]);

    this.target = target;

    this.el = (tmpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
    this.ge.uiView.el.appendChild(this.el);

    this.damage = this.el.querySelector(".damage") as HTMLElement;
    this.scream = this.el.querySelector(".scream") as HTMLElement;

    this._damageColor = this.damageColor(0);
    this._damageShadow = this.damageShadow(0);
  }

  set value(v: number) {
    this._value = v;
    this._trigger = true;
  }

  damageColor(v: number) {
    if (v < 8) {
      return "rgb(255, 255, 255)";
    } else if (v < 10) {
      return "rgb(255, 255, 0)";
    } else {
      return "rgb(255, 0, 0)";
    }
  }

  damageShadow(v: number) {
    if (v < 10) {
      return "0 0 2px rgb(0, 0, 0), 0 0 2px rgb(0, 0, 0)";
    } else {
      return "0 0 2px rgb(255, 255, 255), 0 0 2px rgb(255, 255, 255)";
    }
  }

  destroy() {
    this.el.remove();
  }

  update(_: Engine) {
    let point = this.ge.camera.project(this.position);

    this._translate = `translate(${point.x}px, ${point.y}px)`;

    if (this.target.state == "dead") {
      this._display = "none";
    } else {
      this._display = "initial";
    }

    if (this.hidden) {
      this._display = "none";
    }

    this._damageColor = this.damageColor(this._value);
    this._damageShadow = this.damageShadow(this._value);
  }

  render(_: Engine) {
    this.el.style.transform = this._translate;
    this.el.style.display = this._display;
    this.damage.innerText = String(this._value);
    this.damage.style.color = this._damageColor;
    this.damage.style.textShadow = this._damageShadow;

    if (this._trigger) {
      this.damage.classList.remove("--active");
      setTimeout(() => this.damage.classList.add("--active"));

      if (10 <= this._value) {
        this.scream.classList.remove("--active");
        setTimeout(() => this.scream.classList.add("--active"));
      }

      this._trigger = false;
    }

    if (this.target.state == "dead") {
      this.damage.classList.remove("--active");
      this.scream.classList.remove("--active");
    }
  }
}
