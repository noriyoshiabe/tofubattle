import "./Ability.scss";
import html from "./Ability.html?raw";
import Engine from './Engine';
import { HTMLRenderer, type HTMLRenderView } from "./Renderer";
import Ability, { AbilityType } from "./Ability";
import { nullAs, elementFromHTML, bindAttributes } from './Util';

const tmpl = elementFromHTML<HTMLTemplateElement>(html);

class View implements HTMLRenderView<Ability> {
  el: HTMLElement;
  image = nullAs<HTMLElement>();

  constructor() {
    this.el = (tmpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
    bindAttributes(this, this.el);
  }

  reset() {
    this.el.style.transform = "translate(0, 9999px)";
    this.el.style.display = "none";
    this.image.style.backgroundImage = "var(--image-none)";
    this.el.classList.remove("--active");
    this.el.classList.remove("--blinking");
  }

  render({ camera }: Engine, model: Ability) {
    let point = camera.project(model.position);

    this.el.style.transform = `translate(${point.x}px, ${point.y}px)`;

    switch (model.type) {
    case AbilityType.None:
      this.el.style.display = "none";
      this.image.style.backgroundImage = "var(--image-none)";
      break;
    case AbilityType.SpeedDown:
      this.el.style.display = "initial";
      this.image.style.backgroundImage = "var(--image-speed-down)";
      if (3 >= Math.ceil(model.timeLeft / 1000)) {
        this.el.classList.add("--blinking");
      } else {
        this.el.classList.remove("--blinking");
      }
      break;
    case AbilityType.SpeedUp:
      this.el.style.display = "initial";
      this.image.style.backgroundImage = "var(--image-speed-up)";
      if (3 >= Math.ceil(model.timeLeft / 1000)) {
        this.el.classList.add("--blinking");
      } else {
        this.el.classList.remove("--blinking");
      }
      break;
    case AbilityType.ShotGun:
      this.el.style.display = "initial";
      this.image.style.backgroundImage = "var(--image-shot-gun)";
      this.el.classList.remove("--blinking");
      break;
    }

    if (model.obtained) {
      this.el.classList.remove("--active");
      setTimeout(() => this.el.classList.add("--active"));
      model.obtained = false;
    }
  }
}

export default class AbilityRenderer extends HTMLRenderer<Ability, View> {
  viewFactory() {
    return View;
  }
};
