import Stage from "./Stage";
import Player from "./Player";
import Shot from "./Shot";
import { Enemies }  from "./Enemy";
import { debugView } from "./DebugView";
import type { ViewController } from "./ViewController";
import type { Context } from "./Context";

export default class RoomViewController implements ViewController {
  el: HTMLElement;
  ctx: Context;

  constructor(ctx: Context) {
    this.ctx = ctx;

    this.el = document.createElement("div");
    this.el.style.width = "100%";
    this.el.style.height = "100%";

    this.el.appendChild(this.ctx.ge.canvas);
    this.el.appendChild(this.ctx.ge.uiView.el);

    if (import.meta.env.VITE_DEBUG_VIEW) {
      this.el.appendChild(debugView.el);
    }
  }

  async viewWillAppear() {
    const { ge, srv } = this.ctx;

    const stage = new Stage(ge);
    const shot = new Shot(ge, srv, stage);
    const player = new Player(ge, srv, stage, shot);
    const enemies = new Enemies(ge, srv);

    ge.appendModel(stage);
    ge.appendModel(player);
    ge.appendModel(enemies);
    ge.appendModel(shot);

    ge.run();
    srv.connect();
  }

  async viewDidAppear() {
    this.ctx.settingModal.inRoom = true;
    this.ctx.settingModal.hidden = true;
    this.el.appendChild(this.ctx.settingModal.el);
  }

  async viewDidDisappear() {
    this.ctx.ge.exit();

    this.ctx.srv.send({type: "leave"});
    this.ctx.srv.disconnectPeers();
    this.ctx.srv.disconnect();
  }
}
