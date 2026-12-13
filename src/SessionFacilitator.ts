import StageFactory, { StageID } from "./StageFactory";
import Player from "./Player";
import { TofuState } from "./Tofu";
import Shot from "./Shot";
import Enemy, { Enemies }  from "./Enemy";
import { Items } from "./Item";
import FieldMap from "./FieldMap";
import RankingRenderer from "./RankingRenderer";
import SessionView from "./SessionView";

import type { Context } from "./Context";
import Server from "./Server";
import I18n from "./I18n";
import Peer from "./Peer";
import type { ServerObserver } from "./Server";
import type { PlayerObserver } from "./Player";
import Session from "./Session";
import NPC from "./NPC";

type Mode = "online" | "room" | "sandbox";

export interface SessionFacilitatorObserver {
  onSessionFacilitatorStageIdMismathed?(facilitator: SessionFacilitator, stageId: string): void;
  onSessionFacilitatorMatchResponse?(facilitator: SessionFacilitator, roomId: string): void;
  onSessionFacilitatorMatchFinishResponse?(facilitator: SessionFacilitator): void;
  onSessionFacilitatorNoVacancyResponse?(facilitator: SessionFacilitator): void;
  onSessionFacilitatorForbiddenResponse?(facilitator: SessionFacilitator): void;
  onSessionFacilitatorSessionExit?(facilitator: SessionFacilitator): void;
  onSessionFacilitatorOnSessionTimeout?(facilitator: SessionFacilitator): void;
  onSessionFacilitatorClouldNotEstablishWebRTCConnection?(facilitator: SessionFacilitator): void;
}

export default class SessionFacilitator implements ServerObserver, PlayerObserver {
  ctx: Context;
  stageId: string = StageID.Space;
  roomId: string = "";
  mode: Mode = "online";
  sessionView: SessionView;
  _observers: Array<SessionFacilitatorObserver> = [];
  player: Player | null = null;
  enemies: Enemies | null = null;
  npcs: NPC[] = [];
  killCount: number = 0;

  sessionTimeout: number = 0;

  constructor(ctx: Context, mode: Mode) {
    this.ctx = ctx;
    this.mode = mode;

    this.sessionView = new SessionView();
    this.sessionView.onClickStart = this.onClickStart.bind(this);
    this.sessionView.onClickReplay = this.onClickReplay.bind(this);
    this.sessionView.onExit = this.onExit.bind(this);
  }

  addObserver(ob: SessionFacilitatorObserver) {
    this._observers.push(ob);
  }

  start() {
    const { ge, srv } = this.ctx;

    switch (this.mode) {
    case "online":
      Session.load(this.mode);
      this.ctx.ge.uiView.roomId.innerText = "Online" + (this.roomId ? " #" + this.roomId : "");
      break;
    case "room":
      Session.load(this.mode + "#" + this.roomId);
      this.ctx.ge.uiView.roomId.innerText = "Room #" + this.roomId;
      break;
    case "sandbox":
      Session.clear();
      this.ctx.ge.uiView.roomId.innerText = "Sandbox";
      break;
    }

    this.killCount = 0;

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

    player.addObserver(this);
    this.player = player;

    this.enemies = enemies;

    this.ctx.ge.uiView.el.appendChild(this.sessionView.el);
    this.ctx.ge.controller.enable = true;
    this.ctx.ge.run();

    if (this.mode == "sandbox") {
      this.ctx.ge.queryRenderer(RankingRenderer).enable = true;

      setTimeout(() => {
        const npc = new NPC(this.ctx.ge, this.ctx.srv);
        this.ctx.ge.appendModel(npc);
        this.npcs.push(npc);
      });

      this.sessionView.state = "ready";

      if (import.meta.env.VITE_ENABLE_CONFIG) {
        this.ctx.srv.apiRequest("/api/config").then((r) => {
          Object.assign(this.ctx.config, r.config);
        });
      }
    } else {
      this.ctx.srv.stageId = this.stageId;
      this.ctx.srv.roomId = this.roomId;
      this.ctx.srv.addObserver(this);
      this.ctx.srv.connect();

      this.sessionView.state = "connecting";
    }

    document.body.classList.add("--in-session");

    this.onVisibilityChange = this.onVisibilityChange.bind(this)
    document.addEventListener("visibilitychange", this.onVisibilityChange);

    this.onKeyDown = this.onKeyDown.bind(this);
    window.addEventListener("keydown", this.onKeyDown);
  }

  exit() {
    this.ctx.ge.exit();

    this.player?.removeObserver(this);
    this.player = null;

    this.npcs = [];

    if (this.mode != "sandbox") {
      this.ctx.srv.removeObserver(this);
      this.ctx.srv.sendLeaveMessage();
      this.ctx.srv.disconnectPeers();
      this.ctx.srv.disconnect();
    }

    this.ctx.ge.uiView.roomId.innerText = "";
    this.ctx.ge.uiView.el.removeChild(this.sessionView.el);

    document.body.classList.remove("--in-session");

    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    window.removeEventListener("keydown", this.onKeyDown);

    this.clearSessionTimeout();
  }

  setSessionTimeout() {
    this.clearSessionTimeout();

    if (this.sessionView.hidden) {
      return;
    }

    this.sessionTimeout = setTimeout(() => {
      this.sessionTimeout = 0;
      this._observers.forEach((o) => o.onSessionFacilitatorOnSessionTimeout?.(this));
    }, 30000);
  }

  clearSessionTimeout() {
    if (this.sessionTimeout) {
      clearTimeout(this.sessionTimeout);
      this.sessionTimeout = 0;
    }
  }

  onVisibilityChange() {
    switch (document.visibilityState) {
    case "visible":
      Session.reload();
      this.player?.delegate?.reloadSession();

      switch (this.sessionView.state) {
      case "ready":
      case "killed":
        this.setSessionTimeout();
        break;
      }

      break;
    case "hidden":
      Session.save();
      this.clearSessionTimeout();
      break;
    }
  }

  onKeyDown(e: KeyboardEvent) {
    if (e.key != "Enter" || e.repeat || e.isComposing) {
      return;
    }
    // The view is hidden while the initial nickname dialog is open, and Enter there belongs to the dialog.
    if (this.sessionView.hidden || this.sessionView.exit) {
      return;
    }

    switch (this.sessionView.state) {
    case "ready":
      this.onClickStart();
      break;
    case "killed":
      this.onClickReplay();
      break;
    }
  }

  onServerConnected(srv: Server) {
    if (srv.roomId) {
      this.ctx.ge.queryRenderer(RankingRenderer).enable = true;
      srv.sendEnterMessage({ matching: this.mode == "online" });
    } else {
      if (this.mode == "online") {
        srv.sendMatchMessage();
      }
    }
  }

  onServerTimeOffset(_srv: Server, offset: number) {
    this.ctx.ge.timeOffset = offset;
  }

  onServerStageIdMismathed(_srv: Server, stageId: string) {
    this._observers.forEach((o) => o.onSessionFacilitatorStageIdMismathed?.(this, stageId));
  }

  onServerMatchWaitingResponse(_srv: Server) {
    this.sessionView.waiting = true;
    if (this.sessionView.state != "killed") {
      const player = this.ctx.ge.queryModel(Player);
      if (!player.ready) {
        this.sessionView.state = "ready";
      } else {
        this.sessionView.state = "playing";
      }
    }

    this.ctx.ge.queryRenderer(RankingRenderer).enable = false;

    if (0 == this.npcs.length) {
      const npc = new NPC(this.ctx.ge, this.ctx.srv);
      npc.shouldIncrementKillCount = false;
      this.ctx.ge.appendModel(npc);
      this.npcs.push(npc);
    }

    this.clearSessionTimeout();
  }

  onServerMatchResponse(srv: Server, roomId: string) {
    this.ctx.srv.roomId = this.roomId = roomId;
    this.ctx.ge.queryRenderer(RankingRenderer).enable = true;
    this.ctx.ge.uiView.roomId.innerText = "Online" + " #" + this.roomId;

    this.sessionView.waiting = false;

    let delaySendingEnter;

    if (this.sessionView.state != "connecting") {
      this.sessionView.state = "matched";
      delaySendingEnter = 250;
    } else {
      delaySendingEnter = 750;
    }

    const player = this.ctx.ge.queryModel(Player);
    player.exit();
    this.npcs.forEach((npc) => npc.exit());

    const items = this.ctx.ge.queryModel(Items);
    items.clear();

    setTimeout(() => {
      player.finish()

      this.npcs.forEach((npc) => {
        this.ctx.ge.removeModel(npc);
        npc.destroy();
      });
      this.npcs = [];

      srv.sendEnterMessage({ matching: true });
    }, delaySendingEnter);


    this._observers.forEach((o) => o.onSessionFacilitatorMatchResponse?.(this, roomId));
  }

  onServerMatchFinishResponse(srv: Server) {
    this.roomId = srv.roomId = "";
    srv.sendMatchMessage();
    this.ctx.ge.uiView.roomId.innerText = "Online";

    this._observers.forEach((o) => o.onSessionFacilitatorMatchFinishResponse?.(this));
  }

  onServerNoVacancyResponse(srv: Server) {
    if (this.mode == "online") {
      this.roomId = srv.roomId = "";
      this.ctx.ge.uiView.roomId.innerText = "Online";
      srv.sendMatchMessage();
    }

    this._observers.forEach((o) => o.onSessionFacilitatorNoVacancyResponse?.(this));
  }

  onServerForbiddenResponse(srv: Server) {
    if (this.mode == "online") {
      this.roomId = srv.roomId = "";
      this.ctx.ge.uiView.roomId.innerText = "Online";
      srv.sendMatchMessage();
    }

    this._observers.forEach((o) => o.onSessionFacilitatorForbiddenResponse?.(this));
  }

  onServerPeerConnectionsConfirmed(_: Server, confirmedAll: boolean) {
    if (["connecting", "matched"].includes(this.sessionView.state)) {
      if (!confirmedAll && this.enemies?.isNotConnectedToAllEnemies) {
        this.clearSessionTimeout();
        this._observers.forEach((o) => o.onSessionFacilitatorClouldNotEstablishWebRTCConnection?.(this));
        return;
      }

      setTimeout(() => {
        this.sessionView.state = "ready";
        const player = this.ctx.ge.queryModel(Player);
        this.ctx.ge.camera.follow(player);
        this.setSessionTimeout();
      }, this.sessionView.state == "matched" ? 500 : 0);
    }
  }

  onServerAbortConnectedToPeer(_server: Server, _peer: Peer) {
    if (!this.enemies?.count) {
      this.ctx.notification.notice(I18n.t("ClOULD_NOT_ESTABLISH_CONNECTION_TO_OPPONENT"));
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
      if (this.sessionView.state != "matched") {
        this.sessionView.killer = player.killer;
        this.sessionView.state = "killed";

        if (player.killer) {
          this.ctx.ge.camera.follow(player.killer);
        }

        this.setSessionTimeout();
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

      this.clearSessionTimeout();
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

      this.setSessionTimeout();
    }
  }

  onPlayerIncrementKillCount(_player: Player) {
    this.killCount++;

    if (this.mode == "sandbox") {
      switch (this.killCount) {
      case 2:
      case 5:
        if (this.npcs.length < this.ctx.setting.opponents) {
          const npc = new NPC(this.ctx.ge, this.ctx.srv);
          this.ctx.ge.appendModel(npc);
          this.npcs.push(npc);
        }
        break;
      }
    }
  }

  onClickStart() {
    this.sessionView.state = "playing";
    this.ctx.ge.queryModel(Player).start();
    this.clearSessionTimeout();
  }

  onClickReplay() {
    this.sessionView.state = "playing";

    const player = this.ctx.ge.queryModel(Player);
    if (this.ctx.ge.camera.subject && this.ctx.ge.camera.subject !== player) {
      player.moveTo(this.ctx.ge.camera.subject.position);
      this.ctx.ge.camera.follow(player);
    }
    player.respawn();

    this.clearSessionTimeout();
  }

  onExit() {
    this._observers.forEach((o) => o.onSessionFacilitatorSessionExit?.(this));
  }
}
