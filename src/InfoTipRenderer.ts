import "./InfoTip.scss";
import html from "./InfoTip.html?raw";
import Engine from './Engine';
import { HTMLRenderer } from "./Renderer";
import Model from "./Model";
import InfoTip from "./InfoTip";
import { nullAs, elementFromHTML, bindAttributes } from './Util';

const tmpl = elementFromHTML<HTMLTemplateElement>(html);

class View {
  el: HTMLElement;
  nicknameLabel = nullAs<HTMLElement>();
  lifeMeter = nullAs<HTMLMeterElement>();

  constructor() {
    this.el = (tmpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
    bindAttributes(this, this.el);
  }

  reset() {
    this.el.style.transform = "translate(0, 9999px)";
    this.el.style.display = "none";
    this.el.style.opacity = "0";
    this.nicknameLabel.style.textShadow = this.textShadowForColor(0);
    this.lifeMeter.value = 0;
    this.lifeMeter.style.setProperty("--meter-optimum-background", this.meterBackgroundForColor(0));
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

  render({ camera }: Engine, model: InfoTip) {
    let point = camera.project(model.position);

    const center = camera.project(camera.center);
    const v = point.clone().subtract(center);
    
    if (0.5 >= model.target.position.y) {
      const margin = 3;
      const xMax = camera.screenWidth - this.el.clientWidth - margin;
      const yMax = camera.screenHeight - this.el.clientHeight - margin;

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

    this.el.style.transform = `translate(${point.x}px, ${point.y}px)`;

    if (!model.target.ready) {
      this.el.style.display = "none";
      this.el.style.opacity = "0";
    } else {
      switch (model.target.state) {
      case "dead":
        this.el.style.display = "none";
        this.el.style.opacity = "0";
        break;
      case "dying":
        this.el.style.display = "initial";
        this.el.style.opacity = String(model.target.alpha);
        break;
      default:
        this.el.style.display = "initial";
        this.el.style.opacity = "1";
        break;
      }
    }

    this.nicknameLabel.innerText = model.nickname;
    this.nicknameLabel.style.textShadow = this.textShadowForColor(model.target.hue);
    this.lifeMeter.value = model.target.life;
    this.lifeMeter.style.setProperty("--meter-optimum-background", this.meterBackgroundForColor(model.target.hue));
  }
}

export default class InfoTipRenderer extends HTMLRenderer {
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

      view.render(ge, m as InfoTip);
      modelsRemoved.delete(m);
    });

    modelsRemoved.forEach((m) => {
      let view = this.views.get(m);
      view && ge.uiView.el.removeChild(view.el);
      this.views.delete(m);
    });
  }
}
