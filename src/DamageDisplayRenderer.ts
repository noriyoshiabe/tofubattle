import "./DamageDisplay.scss";
import html from "./DamageDisplay.html?raw";
import Engine from "./Engine";
import { HTMLRenderer, type HTMLRenderView } from "./Renderer";
import DamageDisplay from "./DamageDisplay";
import { nullAs, elementFromHTML, bindAttributes } from "./Util";
import { TofuState } from "./Tofu";

const tmpl = elementFromHTML<HTMLTemplateElement>(html);

class View implements HTMLRenderView<DamageDisplay> {
  el: HTMLElement;
  damage = nullAs<HTMLElement>();
  scream = nullAs<HTMLElement>();
  screamHot = nullAs<HTMLElement>();

  constructor() {
    this.el = (tmpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
    bindAttributes(this, this.el);
    this.reset();
  }

  reset() {
    this.el.style.transform = "translate(0, 9999px)";
    this.el.style.display = "none";
    this.damage.innerText = "";
    this.damage.style.color = this.damageColor(0);
    this.damage.style.textShadow = this.damageShadow(0);
    this.damage.classList.remove("--active");
    this.scream.classList.remove("--active");
    this.screamHot.classList.remove("--active");
  }

  damageColor(v: number) {
    if (v < 10) {
      return "rgb(255, 255, 255)";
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

  render({ camera }: Engine, model: DamageDisplay) {
    let point = camera.project(model.position);

    this.el.style.transform = point.cssTranslate;

    if (!model.target.ready) {
      this.el.style.display = "none";
    } else {
      if (model.target.state == TofuState.Dead) {
        this.el.style.display = "none";
      } else {
        this.el.style.display = "initial";
      }
    }

    this.damage.innerText = String(model.value);
    this.damage.style.color = this.damageColor(model.value);
    this.damage.style.textShadow = this.damageShadow(model.value);

    if (model.trigger) {
      this.damage.classList.remove("--active");
      setTimeout(() => this.damage.classList.add("--active"));

      if (10 <= model.value) {
        this.scream.classList.remove("--active");
        this.screamHot.classList.remove("--active");

        if (model.target.extra["ByDamagedWater"]) {
          setTimeout(() => this.screamHot.classList.add("--active"));
        } else {
          setTimeout(() => this.scream.classList.add("--active"));
        }
      }

      delete model.target.extra["ByDamagedWater"];
    }

    if (model.target.state == TofuState.Dead) {
      this.damage.classList.remove("--active");
      this.scream.classList.remove("--active");
      this.screamHot.classList.remove("--active");
    }
  }
}

export default class DamageDisplayRenderer extends HTMLRenderer<DamageDisplay, View> {
  viewFactory() {
    return View;
  }
};
