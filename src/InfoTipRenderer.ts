import "./InfoTip.scss";
import html from "./InfoTip.html?raw";
import Engine from "./Engine";
import { HTMLRenderer, type HTMLRenderView } from "./Renderer";
import InfoTip from "./InfoTip";
import { nullAs, elementFromHTML, bindAttributes } from "./Util";
import { TofuState } from "./Tofu";

const tmpl = elementFromHTML<HTMLTemplateElement>(html);

class View implements HTMLRenderView<InfoTip> {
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

    if (model.stickToScreenEdge) {
      const margin = 3;
      const screenWidth = camera.screenWidth;
      const screenHeight = camera.screenHeight;
      const xMax = screenWidth - this.el.clientWidth - margin;
      const yMax = screenHeight - this.el.clientHeight - margin;

      const outOfView =
        point.x < margin || xMax < point.x ||
        point.y < margin || yMax < point.y;

      if (outOfView) {
        const center = camera.project(camera.center);
        const v = point.clone().subtract(center);

        if (point.x < margin) {
          point.x = margin;
          point.y = center.y - v.y * (center.x - margin) / v.x;
        }
        if (screenWidth - margin < point.x) {
          point.x = screenWidth - margin;
          point.y = center.y + v.y * (screenWidth - margin - center.x) / v.x;
        }
        if (point.y < margin) {
          point.x = center.x - v.x * (center.y - margin) / v.y;
          point.y = margin;
        }
        if (screenHeight - margin < point.y) {
          point.x = center.x + v.x * (screenHeight - margin - center.y) / v.y;
          point.y = screenHeight - margin;
        }
      
        point.x = Math.max(margin, Math.min(point.x, xMax));
        point.y = Math.max(margin, Math.min(point.y, yMax));
      }
    }

    this.el.style.transform = point.cssTranslate;

    if (!model.target.ready) {
      this.el.style.display = "none";
      this.el.style.opacity = "0";
    } else {
      switch (model.target.state) {
      case TofuState.Dead:
        this.el.style.display = "none";
        this.el.style.opacity = "0";
        break;
      case TofuState.Dying:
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

export default class InfoTipRenderer extends HTMLRenderer<InfoTip, View> {
  viewFactory() {
    return View;
  }
};
