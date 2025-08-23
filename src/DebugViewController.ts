import "./DebugView.scss";
import html from "./DebugView.html?raw";
import type { ViewController } from "./ViewController";
import Router from "./Router";
import type { Context } from "./Context";
import { elementFromHTML, bindAttributes } from "./Util";

import { Matrix4 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import ManaitaStage from "./ManaitaStage";
import WokStage from "./WokStage";

export default class DebugViewController implements ViewController {
  el: HTMLElement;
  ctx: Context;
  subject: Model;

  constructor(_router: Router, ctx: Context) {
    this.ctx = ctx;
    this.subject = new Sublect(ctx.ge);

    this.el = elementFromHTML<HTMLElement>(html);
    bindAttributes(this, this.el);
  }

  async viewWillAppear() {
    this.ctx.ge.controller.enable = false;
    this.el.appendChild(this.ctx.ge.el);
  }

  async viewWillDisappear() {
    this.ctx.ge.exit();
    this.ctx.ge.controller.enable = false;
    this.el.removeChild(this.ctx.ge.el);
  }

  onClickErrorReportingTest(_: Event) {
    this.execHoge(null);
  }

  execHoge(hoge: any) {
    hoge();
  }

  onClickManaitaStage(_: Event) {
    this.ctx.ge.exit();
    this.ctx.ge.appendModel(new ManaitaStage(this.ctx.ge));
    this.ctx.ge.appendModel(this.subject);
    this.ctx.ge.camera.follow(this.subject);
    this.ctx.ge.controller.enable = true;
    this.ctx.ge.run();
  }

  onClickWokStage(_: Event) {
    this.ctx.ge.exit();
    this.ctx.ge.appendModel(new WokStage(this.ctx.ge));
    this.ctx.ge.appendModel(this.subject);
    this.ctx.ge.camera.follow(this.subject);
    this.ctx.ge.controller.enable = true;
    this.ctx.ge.run();
  }

  onClickStopRendering(_: Event) {
    this.ctx.ge.exit();
    this.ctx.ge.controller.enable = false;
    this.ctx.ge.clearViewport();
  }
}

class Sublect extends Model {
  update(ge: Engine) {
    let v = ge.controller.moveVectorForKeyboard();
    if (v.isZero()) {
      v = ge.controller.moveVectorForPad();
    }
    v.scale(50 * 0.5 * (ge.dt / 1000));

    if (!v.isZero()) {
      const position = this.position.add(v);
      this.modelMatrix = Matrix4.fromTranslation(position);
    }
  }
}
