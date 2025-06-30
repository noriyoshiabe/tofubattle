import StageFactory from "./StageFactory";
import Player from "./Player";
import Shot from "./Shot";
import Enemy, { Enemies }  from "./Enemy";
import { Items } from "./Item";
import FieldMap from "./FieldMap";
import type { ViewController } from "./ViewController";
import SettingModal from "./SettingModal";
import EntryView from "./EntryView";
import Router, { RedirectError } from "./Router";
import TopViewController from "./TopViewController";

import type { Context } from "./Context";
import Server from "./Server";
import Peer from "./Peer";
import type { ServerObserver } from "./Server";
import type { PlayerObserver } from "./Player";
import Session from "./Session";
import { isIOS } from "./Util";

import "./RoomView.scss";

export default class RoomViewController implements ViewController, ServerObserver, PlayerObserver {
  el: HTMLElement;
  ctx: Context;
  settingModal: SettingModal;
  entryView: EntryView;

  constructor(ctx: Context) {
    this.ctx = ctx;

    this.el = document.createElement("div");
    this.el.classList.add("RoomView");
    this.el.addEventListener("touchend", this.onTouchEnd.bind(this));

    this.settingModal = new SettingModal(this.ctx.ge);
    this.el.appendChild(this.settingModal.el);

    this.entryView = new EntryView();
    this.entryView.onClickStart = this.onClickStart.bind(this);
    this.entryView.onClickReplay = this.onClickReplay.bind(this);
  }

  async viewWillAppear() {
    const { ge, srv } = this.ctx;

    let roomId;
    if (location.hash.match(/^#./)) {
      roomId = location.hash.substring(1);
    } else {
      throw new RedirectError("/");
    }

    Session.load(srv.roomId);

    const stageId = new URL(location.href).searchParams.get("s");
    if (!stageId) {
      throw new RedirectError(`/room?s=1#${roomId}`);
    }

    srv.roomId = roomId;
    srv.stageId = Number(stageId);

    const stage = StageFactory.create(ge, srv.stageId);
    if (!stage) {
      throw new RedirectError("/");
    }

    const shot = new Shot(ge, srv);
    const player = new Player(ge, srv);
    const enemies = new Enemies(ge, srv);
    const items = new Items(ge, srv);
    const fieldMap = new FieldMap(ge);

    ge.appendModel(stage);
    ge.appendModel(shot);
    ge.appendModel(player);
    ge.appendModel(enemies);
    ge.appendModel(items);
    ge.appendModel(fieldMap);

    srv.addObserver(this);
    player.addObserver(this);

    ge.controller.enable = true;
    ge.run();

    srv.connect();

    this.settingModal.hidden = true;
    this.entryView.state = "connecting";

    this.el.appendChild(this.ctx.ge.el);
    this.ctx.ge.uiView.roomId.innerText = location.hash;
    this.ctx.ge.uiView.el.appendChild(this.entryView.el);
  }

  async viewWillDisappear(router: Router) {
    this.ctx.ge.queryModel(Player).removeObserver(this);
    this.ctx.srv.removeObserver(this);

    this.ctx.ge.exit();

    this.ctx.srv.send({type: "leave"});
    this.ctx.srv.disconnectPeers();
    this.ctx.srv.disconnect();

    this.ctx.ge.uiView.roomId.innerText = "";
    this.ctx.ge.uiView.el.removeChild(this.entryView.el);
    
    if (router.next instanceof TopViewController) {
      router.next.stageId = this.ctx.srv.stageId;
    }
  }

  onServerStageIdMismathed(srv: Server, stageId: number) {
    location.href = `/room?s=${stageId}#${srv.roomId}`;
  }

  onServerPeerConnectionsConfirmed(_: Server) {
    if (this.entryView.state == "connecting") {
      this.entryView.state = "ready";
    }
  }

  onServerDisonnectedPeer(_: Server, peer: Peer) {
    const player = this.ctx.ge.queryModel(Player);
    if (player.state == "dead") {
      if (player.killer instanceof Enemy && player.killer.id == peer.id) {
        if (this.ctx.ge.camera.subject == player.killer) {
          player.moveTo(player.killer.position);
        }
        player.killer = null;
        this.ctx.ge.camera.follow(player);
      }
    }
  }

  onPlayerStateChange(player: Player) {
    if (player.state == "dead") {
      this.entryView.killer = player.killer;
      this.entryView.state = "killed";

      if (player.killer) {
        this.ctx.ge.camera.follow(player.killer);
      }
    }
  }

  onPlayerMove(player: Player) {
    if (player.state == "dead") {
      if (this.ctx.ge.camera.subject && this.ctx.ge.camera.subject !== player) {
        if (this.ctx.ge.now - player.stateChangedAt > 1000) {
          player.moveTo(this.ctx.ge.camera.subject.position);
          this.ctx.ge.camera.follow(player);
        }
      }
    }
  }

  onPlayerStop(player: Player) {
    if (player.state == "dead") {
      if (player.killer) {
        if (this.ctx.ge.camera.subject && this.ctx.ge.camera.subject !== player.killer) {
          this.ctx.ge.camera.follow(player.killer);
        }
      } else {
        // For respawn after fall down.
        if (this.ctx.ge.camera.subject && this.ctx.ge.camera.subject === player) {
          player.moveToCenter();
        }
      }
    }
  }

  onClickStart() {
    this.entryView.state = "playing";
    this.ctx.ge.queryModel(Player).start();
  }

  onClickReplay() {
    this.entryView.state = "playing";

    const player = this.ctx.ge.queryModel(Player);
    if (this.ctx.ge.camera.subject && this.ctx.ge.camera.subject !== player) {
      player.moveTo(this.ctx.ge.camera.subject.position);
      this.ctx.ge.camera.follow(player);
    }
    player.respawn();
  }

  onTouchEnd(e: Event) {
    if (isIOS()) {
      // Suppress display selection magnifier popup on iOS mobile Safari.
      if (!(e.target instanceof HTMLAnchorElement) && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
      }
    }
  }
}
