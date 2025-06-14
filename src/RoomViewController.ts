import Stage from "./Stage";
import Player from "./Player";
import Shot from "./Shot";
import { Enemies }  from "./Enemy";
import { debugView } from "./DebugView";
import type { ViewController } from "./ViewController";
import type { Context } from "./Context";

import "./RoomView.scss";
import html from "./RoomView.html?raw";
import { elementFromHTML, nullAs, bindAttributes } from './Util';

import Server from "./Server";
import type { ServerObserver } from "./Server";
import type { PlayerObserver } from "./Player";

export default class RoomViewController implements ViewController, ServerObserver, PlayerObserver {
  el: HTMLElement;
  ctx: Context;

  overlay = nullAs<HTMLElement>();
  message = nullAs<HTMLElement>();
  start = nullAs<HTMLAnchorElement>();
  replay = nullAs<HTMLAnchorElement>();

  constructor(ctx: Context) {
    this.ctx = ctx;

    this.el = elementFromHTML<HTMLElement>(html);
    bindAttributes(this, this.el);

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

    this.overlay.classList.remove("--hidden");
    this.message.classList.remove("--hidden");
    this.start.classList.add("--hidden");
    this.replay.classList.add("--hidden");

    this.message.innerText = "Connectiong...";

    srv.addObserver(this);
    player.addObserver(this);
  }

  async viewDidAppear() {
    this.ctx.settingModal.inRoom = true;
    this.ctx.settingModal.hidden = true;
    this.el.appendChild(this.ctx.settingModal.el);
  }

  async viewDidDisappear() {
    this.ctx.ge.queryModel(Player).removeObserver(this);
    this.ctx.srv.removeObserver(this);

    this.ctx.ge.exit();

    this.ctx.srv.send({type: "leave"});
    this.ctx.srv.disconnectPeers();
    this.ctx.srv.disconnect();
  }

  onServerPeerConnectionsConfirmed(_: Server) {
    this.message.innerText = "Are you ready?";
    this.overlay.classList.remove("--hidden");
    this.start.classList.remove("--hidden");
  }

  onPlayerStateChange(player: Player) {
    if (player.state == "dead") {
      this.overlay.classList.remove("--hidden");
      this.start.classList.add("--hidden");
      this.replay.classList.add("--hidden");

      const message = (n: Number) => `You can replay in ${n} seconds.`;

      this.message.innerText = message(3);
      setTimeout(() => this.message.innerText = message(2), 1000);
      setTimeout(() => this.message.innerText = message(1), 2000);

      setTimeout(() => {
        this.message.innerText = "Are you ready?";
        this.replay.classList.remove("--hidden");
      }, 3000);
    }
  }

  onClickStart(e: Event) {
    e.preventDefault();

    this.overlay.classList.add("--hidden");
    this.ctx.ge.queryModel(Player).start();
  }

  onClickReplay(e: Event) {
    e.preventDefault();

    this.overlay.classList.add("--hidden");
    this.ctx.ge.queryModel(Player).respawn();
  }
}
