import "./KillCountDisplay.scss";
import html from "./KillCountDisplay.html?raw";
import Engine from './Engine';
import { HTMLRenderer, type HTMLRenderView } from "./Renderer";
import KillCountDisplay from "./KillCountDisplay";
import { nullAs, elementFromHTML, bindAttributes } from './Util';

const tmpl = elementFromHTML<HTMLTemplateElement>(html);

class View implements HTMLRenderView<KillCountDisplay> {
  el: HTMLElement;
  container = nullAs<HTMLElement>();
  count = nullAs<HTMLElement>();

  constructor() {
    this.el = (tmpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
    bindAttributes(this, this.el);
    this.reset();
  }

  reset() {
    this.el.style.transform = "translate(0, 9999px)";
    this.el.style.display = "none";
    this.count.innerText = "";
    this.container.classList.remove("--active");
  }

  render({ camera }: Engine, model: KillCountDisplay) {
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

    this.count.innerText = String(model.value);

    if (model.trigger) {
      this.container.classList.remove("--active");
      setTimeout(() => this.container.classList.add("--active"));
    }

    if (model.target.state == "dead") {
      this.container.classList.remove("--active");
    }
  }
}

export default class KillCountDisplayRenderer extends HTMLRenderer<KillCountDisplay, View> {
  viewFactory() {
    return View;
  }
};
