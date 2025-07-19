import StageFactory, { StageID } from "./StageFactory";
import Player from "./Player";
import { TofuState } from "./Tofu";
import Shot from "./Shot";
import Enemy, { Enemies }  from "./Enemy";
import { Items } from "./Item";
import FieldMap from "./FieldMap";
import SessionView from "./SessionView";

import type { Context } from "./Context";
import Server from "./Server";
import Peer from "./Peer";
import type { ServerObserver } from "./Server";
import type { PlayerObserver } from "./Player";
import Session from "./Session";

export interface SessionFacilitatorObserver {
  onSessionFacilitatorStageIdMismathed?(facilitator: SessionFacilitator, stageId: string): void;
}

export default class SessionFacilitator implements ServerObserver, PlayerObserver {
  ctx: Context;
  stageId: string = StageID.Space;
  roomId: string = "";
  sessionView: SessionView;
  _observers: Array<SessionFacilitatorObserver> = [];

  constructor(ctx: Context) {
    this.ctx = ctx;

    this.sessionView = new SessionView();
    this.sessionView.onClickStart = this.onClickStart.bind(this);
    this.sessionView.onClickReplay = this.onClickReplay.bind(this);
  }

  addObserver(ob: SessionFacilitatorObserver) {
    this._observers.push(ob);
  }

  start() {
    const { ge, srv } = this.ctx;

    const stage = StageFactory.create(ge, this.stageId);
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

    Session.load(this.roomId);

    this.ctx.ge.controller.enable = true;
    this.ctx.ge.run();

    this.ctx.srv.stageId = this.stageId;
    this.ctx.srv.roomId = this.roomId;

    this.ctx.srv.connect();

    this.sessionView.state = "connecting";

    this.ctx.ge.uiView.roomId.innerText = "Room #" + this.roomId;
    this.ctx.ge.uiView.el.appendChild(this.sessionView.el);
  }

  exit() {
    this.ctx.ge.queryModel(Player).removeObserver(this);
    this.ctx.srv.removeObserver(this);

    this.ctx.ge.exit();

    this.ctx.srv.send({type: "leave"});
    this.ctx.srv.disconnectPeers();
    this.ctx.srv.disconnect();

    this.ctx.ge.uiView.roomId.innerText = "";
    this.ctx.ge.uiView.el.removeChild(this.sessionView.el);
  }

  onServerTimeOffset(_srv: Server, offset: number) {
    this.ctx.ge.timeOffset = offset;
  }

  onServerStageIdMismathed(_srv: Server, stageId: string) {
    this._observers.forEach((o) => o.onSessionFacilitatorStageIdMismathed?.(this, stageId));
  }

  onServerPeerConnectionsConfirmed(_: Server) {
    if (this.sessionView.state == "connecting") {
      this.sessionView.state = "ready";
    }
  }

  onServerDisonnectedPeer(_: Server, peer: Peer) {
    const player = this.ctx.ge.queryModel(Player);
    if (player.state == TofuState.Dead) {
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
    if (player.state == TofuState.Dead) {
      this.sessionView.killer = player.killer;
      this.sessionView.state = "killed";

      if (player.killer) {
        this.ctx.ge.camera.follow(player.killer);
      }
    }
  }

  onPlayerMove(player: Player) {
    if (player.state == TofuState.Dead) {
      if (this.ctx.ge.camera.subject && this.ctx.ge.camera.subject !== player) {
        if (this.ctx.ge.now - player.stateChangedAt > 1000) {
          player.moveTo(this.ctx.ge.camera.subject.position);
          this.ctx.ge.camera.follow(player);
        }
      }
    }
  }

  onPlayerStop(player: Player) {
    if (player.state == TofuState.Dead) {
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
    this.sessionView.state = "playing";
    this.ctx.ge.queryModel(Player).start();
  }

  onClickReplay() {
    this.sessionView.state = "playing";

    const player = this.ctx.ge.queryModel(Player);
    if (this.ctx.ge.camera.subject && this.ctx.ge.camera.subject !== player) {
      player.moveTo(this.ctx.ge.camera.subject.position);
      this.ctx.ge.camera.follow(player);
    }
    player.respawn();
  }
}
