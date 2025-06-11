import "./DamageDisplay.scss";
import html from "./DamageDisplay.html?raw";
import Engine from './Engine';
import { HTMLRenderer } from "./Renderer";
import Model from "./Model";
import DamageDisplay from "./DamageDisplay";
import { nullAs, elementFromHTML, bindAttributes } from './Util';

const tmpl = elementFromHTML<HTMLTemplateElement>(html);

class View {
  el: HTMLElement;
  damage = nullAs<HTMLElement>();
  scream = nullAs<HTMLElement>();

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

    this.el.style.transform = `translate(${point.x}px, ${point.y}px)`;

    if (!model.target.ready) {
      this.el.style.display = "none";
    } else {
      if (model.target.state == "dead") {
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
        setTimeout(() => this.scream.classList.add("--active"));
      }
    }

    if (model.target.state == "dead") {
      this.damage.classList.remove("--active");
      this.scream.classList.remove("--active");
    }
  }
}

export default class DamageDisplayRenderer extends HTMLRenderer {
  views: Map<Model, View> = new Map();

  constructor(ge: Engine) {
    super(ge);
  }

  render(ge: Engine, models: Model[]) {
    const modelsRemoved = new Set<Model>(Array.from(this.views.keys()));

    models.forEach((m) => {
      let view = this.views.get(m);
      if (!view) {
        view = new View();
        view.reset();
        ge.uiView.el.appendChild(view.el);
        this.views.set(m, view);
      }

      view.render(ge, m as DamageDisplay);
      modelsRemoved.delete(m);
    });

    modelsRemoved.forEach((m) => {
      let view = this.views.get(m);
      view && ge.uiView.el.removeChild(view.el);
      this.views.delete(m);
    });
  }
}
