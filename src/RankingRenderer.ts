import "./Ranking.scss";
import html from "./Ranking.html?raw";
import Engine from "./Engine";
import { HTMLRenderer, type HTMLRenderView } from "./Renderer";
import Model from "./Model";
import Ranking from "./Ranking";
import { nullAs, elementFromHTML, bindAttributes } from "./Util";

const tmpl = elementFromHTML<HTMLTemplateElement>(html);

class View implements HTMLRenderView<Ranking> {
  el: HTMLElement;
  nickname = nullAs<HTMLElement>();
  killCount = nullAs<HTMLElement>();

  constructor() {
    this.el = (tmpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
    bindAttributes(this, this.el);
  }

  reset() {
    this.nickname.style.textShadow = this.textShadowForColor(0);
    this.el.classList.remove("--connecting");
  }

  textShadowForColor(c: number) {
    if (c == 0) {
      return "0 0 1px hsl(0deg 0% 40%), 0 0 1px hsl(0deg 0% 40%)";
    } else {
      return `0 0 1px hsl(${c}deg 100% 40%), 0 0 1px hsl(${c}deg 100% 40%)`;
    }
  }

  render(_: Engine, model: Ranking) {
    
    if (model.targetNotConnected) {
      this.el.classList.add("--connecting");
    } else {
      this.el.classList.remove("--connecting");

      this.nickname.innerText = model.target.info.nickname;
      this.nickname.style.textShadow = this.textShadowForColor(model.target.hue);
      this.killCount.innerText = String(model.target.killCount);
    }

    setTimeout(() => this.el.dataset.rank = String(model.rank));
  }
}

export default class RankingRenderer extends HTMLRenderer<Ranking, View> {
  enable: boolean = true;

  viewFactory() {
    return View;
  }

  render(ge: Engine, models: Model[]) {
    super.render(ge, this.enable ? models: []);
  }
};
