import "./TopView.scss";
import html from "./TopView.html?raw";
import type { ViewController } from "./ViewController";
import { elementFromHTML, nullAs, bindAttributes, debounce, suppressMagnifierPopup, randomBase36 } from "./Util";
import logoImgUrl from "./assets/logo.svg";
import type { Context } from "./Context";
import StageFactory, { StageID } from "./StageFactory";
import Stage from "./Stage";
import NPC from "./NPC";
import Player from "./Player";
import { TofuState } from "./Tofu";
import type { PlayerObserver } from "./Player";
import Model from "./Model";
import Shot from "./Shot";
import { Items } from "./Item";
import RankingRenderer from "./RankingRenderer";
import Router from "./Router";
import Session from "./Session";
import type { APIRoomResponse } from "./Server";
import SettingModal from "./SettingModal";
import InformationModal from "./InformationModal";
import STUNModal from "./STUNModal";
import InitialSettingDialog from "./InitialSettingDialog";
import I18n from "./I18n";
import ConnectivityChecker from "./ConnectivityChecker";

type Page = "mode" | "room";

export default class TopViewController implements ViewController, PlayerObserver {
  el: HTMLElement;
  preview = nullAs<HTMLElement>();
  logo = nullAs<HTMLImageElement>();
  version = nullAs<HTMLElement>();
  pages = nullAs<HTMLElement>();
  roomId = nullAs<HTMLInputElement>();
  status = nullAs<HTMLElement>();
  connecting = nullAs<HTMLElement>();
  users = nullAs<HTMLElement>();
  enterRoom = nullAs<HTMLAnchorElement>();
  notice = nullAs<HTMLElement>();
  terms = nullAs<HTMLAnchorElement>();
  online = nullAs<HTMLAnchorElement>();
  room = nullAs<HTMLAnchorElement>();
  sandbox = nullAs<HTMLAnchorElement>();
  createRoom = nullAs<HTMLAnchorElement>();
  switchStage = nullAs<HTMLAnchorElement>();
  landscapeRecommendation = nullAs<HTMLElement>();
  fullscreen = nullAs<HTMLElement>();
  settingModal: SettingModal;
  informationModal: InformationModal;
  stunModal: STUNModal;
  connectivity = nullAs<HTMLElement>();
  initialSettingDialog: InitialSettingDialog;

  router: Router;
  ctx: Context;
  requestSeq: number = 0;
  stageId: string = StageID.Space;
  stage: Stage | null = null;
  npcs: NPC[] = [];
  models: Model[] = [];
  npcInterval: number | null = null;
  _page: Page = "mode";
  connectivityChecker = new ConnectivityChecker();
  isSTUNUnreachable = false;

  constructor(router: Router, ctx: Context) {
    this.router = router;
    this.ctx = ctx;

    this.el = elementFromHTML<HTMLElement>(html);

    this.onRoomIdInput = debounce(this.onRoomIdInput.bind(this), 500);

    bindAttributes(this, this.el);
    suppressMagnifierPopup(this.el);

    this.logo.src = logoImgUrl;
    this.version.innerText = "Version " + __VERSION__;
    this.roomId.value = localStorage.getItem("lastRoomId") || "";
    this.users.classList.add("--hidden");
    this.enterRoom.classList.add("--hidden");
    this.notice.classList.add("--hidden");
    this.createRoom.classList.add("--hidden");
    this.connecting.classList.add("--hidden");

    this.settingModal = new SettingModal(this.ctx);
    this.el.appendChild(this.settingModal.el);

    this.informationModal = new InformationModal();
    this.el.appendChild(this.informationModal.el);

    this.stunModal = new STUNModal();
    this.el.appendChild(this.stunModal.el);

    this.initialSettingDialog = new InitialSettingDialog(this.ctx);
    this.el.appendChild(this.initialSettingDialog.el);

    screen.orientation.addEventListener("change", this.onScreenOrientationChange.bind(this));
    this.onScreenOrientationChange();

    if (!document.documentElement.requestFullscreen) {
      this.fullscreen.classList.add("--hidden");
    } else {
      this.el.classList.add("--hasFullscreen")
    }
  }

  onScreenOrientationChange(_e?: Event) {
    if (screen.orientation.type.startsWith("landscape")) {
      this.landscapeRecommendation.classList.add("--hidden");
    } else {
      this.landscapeRecommendation.classList.remove("--hidden");
    }
  }

  onClickSetting(_: Event) {
    this.settingModal.show();
  }

  onClickInformation(_: Event) {
    this.informationModal.show();
  }

  onClickSTUN(_: Event) {
    this.stunModal.show();
  }

  onClickFullScreen(_e: Event) {
    document.documentElement.requestFullscreen();
  }

  async viewWillAppear() {
    this.terms.innerText = I18n.t("TERMS");
    this.upateLinkStageId();
    this.setupPreview();

    this.ctx.ge.controller.enable = false;
    this.ctx.ge.timeOffset = 0;
    this.ctx.ge.run();

    this.checkConnectivity();

    document.body.dataset.stageId = this.stageId;
  }

  async viewDidAppear() {
    if (import.meta.env.VITE_MAINTENANCE || import.meta.env.VITE_SYSTEM_FAILURE) {
      this.online.classList.add("--hidden");
      this.room.classList.add("--hidden");

      if (import.meta.env.VITE_SYSTEM_FAILURE) {
        this.ctx.notification.alert(I18n.t("SYSTEM_FAILURE_NOTICE"), { timeout: 0 });
      } else {
        this.ctx.notification.warning(I18n.t("MAINTENANCE_NOTICE"), { timeout: 0 });
      }

      this.page = "mode";
    }

    this.preview.appendChild(this.ctx.ge.el);

    if (this.page == "room") {
      !this.router.current && this.connecting.classList.remove("--hidden");
      await this.update(++this.requestSeq);
      !this.router.current && this.connecting.classList.add("--hidden");
    }

    this.landscapeRecommendation.classList.remove("--active");
    setTimeout(() => this.landscapeRecommendation.classList.add("--active"));
  }

  async viewWillDisappear() {
    this.destoryModels();
    this.ctx.ge.exit();

    if (this.npcInterval) {
      clearInterval(this.npcInterval);
      this.npcInterval = null;
    }

    this.informationModal.close();
    this.stunModal.close();

    delete document.body.dataset.stageId;
  }

  async update(seq: number) {
    if (this.roomId.value) {
      const roomId = this.roomId.value;

      const room = await fetch(`/api/rooms/${roomId}`).then((r) => r.json()).catch(() => ({ clients: [] })) as APIRoomResponse;
      if (!room.stage_id) {
        room.stage_id = StageID.Space;
      }

      const selfId = Session.clientId;
      const clients = room.clients.filter((u) => u.id != selfId);

      if (seq != this.requestSeq) {
        return;
      }

      if (room.forbidden) {
        this.status.classList.add("--hidden");
        this.users.classList.add("--hidden");
        this.enterRoom.classList.add("--hidden");
        this.notice.classList.add("--hidden");
        this.createRoom.classList.add("--hidden");
        this.switchStage.classList.remove("--hidden");
        this.notice.classList.remove("--hidden");
        this.notice.innerText = "Forbidden.";
        return;
      }

      if (clients.length) {
        if (clients.length == 1) {
          this.status.innerText = clients.length + " user is playing.";
        } else {
          this.status.innerText = clients.length + " users are playing.";
        }

        while (this.users.lastChild) {
          this.users.removeChild(this.users.lastChild);
        }

        clients.forEach((c) => {
          const li = document.createElement("li");
          li.innerText = c.user_info.nickname;
          this.users.appendChild(li);
        });

        this.users.classList.remove("--hidden");

        this.enterRoom.href = `/room?s=${room.stage_id}#${roomId}`;

        if (room.no_vacancy) {
          this.enterRoom.classList.add("--hidden");
          this.notice.classList.remove("--hidden");
          this.notice.innerText = "No vacancy.";
        } else {
          this.enterRoom.classList.remove("--hidden");
          this.notice.classList.add("--hidden");
        }

        this.createRoom.classList.add("--hidden");
        this.switchStage.classList.add("--hidden");

        if (this.stageId != room.stage_id) {
          this.stageId = room.stage_id;
          this.switchStageModel();
        }
      } else {
        this.status.innerText = "This ID is not in use now.";
        this.users.classList.add("--hidden");
        this.enterRoom.classList.add("--hidden");
        this.notice.classList.add("--hidden");
        this.createRoom.innerText = "Create room";
        this.createRoom.classList.remove("--hidden");
        this.createRoom.href = `/room?s=${this.stageId}#${roomId}`;
        this.switchStage.classList.remove("--hidden");
      }

      this.status.classList.remove("--hidden");
    } else {
      this.status.classList.add("--hidden");
      this.users.classList.add("--hidden");
      this.enterRoom.classList.add("--hidden");
      this.notice.classList.add("--hidden");
      this.createRoom.classList.remove("--hidden");
      this.createRoom.innerText = "Or create by random ID.";
      this.createRoom.href = "";
      this.switchStage.classList.remove("--hidden");
    }
  }

  set page(page: Page) {
    if (page == "room") {
      this.pages.classList.add("--room");
    } else {
      this.pages.classList.remove("--room");
    }
    this._page = page;
  }

  get page() {
    return this._page;
  }

  onClickOnline(e: Event) {
    if (this.isSTUNUnreachable) {
      e.preventDefault();
      this.stunModal.show();
    } else {
      this.checkSettingBeforeTransit(e, () => {});
    }
  }

  checkSettingBeforeTransit(e: Event, callback: () => void) {
    if (this.ctx.setting.isNicknameNotSet) {
      e.preventDefault();

      this.initialSettingDialog.show(() => {
        callback();

        if (e.target instanceof HTMLAnchorElement) {
          this.router.transit(e.target.href);
        }
      });
    } else {
      callback();
    }
  }

  onClickRoom(_: Event) {
    this.page = "room";

    (async () => {
      await this.update(++this.requestSeq);
    })();
  }

  onCreateBackFromRoom(_: Event) {
    this.page = "mode";
    this.switchStage.classList.remove("--hidden");
  }

  onRoomIdInput(_: Event) {
    (async () => {
      await this.update(++this.requestSeq);
    })();
  }

  onRoomIdKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter") {
      this.roomId.blur();
    }
  }

  onEnterRoomClick(e: Event) {
    this.checkSettingBeforeTransit(e, () => {
      localStorage.setItem("lastRoomId", this.roomId.value);
    });
  }

  onCreateRoomClick(e: Event) {
    if (!this.roomId.value) {
      e.preventDefault();
      this.roomId.value = randomBase36(12);
      this.roomId.dispatchEvent(new Event("input", { bubbles: true }));
    } else {
      this.checkSettingBeforeTransit(e, () => {
        localStorage.setItem("lastRoomId", this.roomId.value);
      });
    }
  }

  onClickSwitchStage(_: Event) {
    this.stageId = StageID.next(this.stageId);
    this.upateLinkStageId();
    this.switchStageModel();

    document.body.dataset.stageId = this.stageId;
  }

  upateLinkStageId() {
    this.online.href = `/online?s=${this.stageId}`;
    this.sandbox.href = `/sandbox?s=${this.stageId}`;

    if (this.roomId.value) {
      this.createRoom.href = `/room?s=${this.stageId}#${this.roomId.value}`;
    }
  }

  setupPreview() {
    if (this.npcInterval) {
      clearInterval(this.npcInterval);
      this.npcInterval = null;
    }

    this.stage = StageFactory.create(this.ctx.ge, this.stageId);
    if (this.stage) {
      const shot = new Shot(this.ctx.ge, this.ctx.srv);
      this.ctx.ge.appendModel(shot);
      this.models.push(shot);

      const items = new Items(this.ctx.ge, this.ctx.srv);
      this.ctx.ge.appendModel(items);
      this.models.push(items);

      this.ctx.ge.appendModel(this.stage);
      const npc = new NPC(this.ctx.ge, this.ctx.srv);
      npc.ctx.useFixedDifficulty("hard");
      npc.addObserver(this)
      this.ctx.ge.appendModel(npc);
      this.npcs.push(npc);
      this.ctx.ge.camera.follow(npc);

      this.npcInterval = setInterval(() => {
        const npc = new NPC(this.ctx.ge, this.ctx.srv);
        npc.ctx.useFixedDifficulty("hard");
        npc.addObserver(this)
        this.ctx.ge.appendModel(npc);
        this.npcs.push(npc);

        if (2 <= this.npcs.length) {
          if (this.npcInterval) {
            clearInterval(this.npcInterval);
            this.npcInterval = null;
          }
        }
      }, 5000);
    }

    this.ctx.ge.queryRenderer(RankingRenderer).enable = false;
  }

  destoryModels() {
    if (this.stage) {
      this.stage.destroy();
      this.ctx.ge.removeModel(this.stage);
      this.stage = null;

      for (let npc of this.npcs) {
        npc.removeObserver(this);
        npc.destroy();
        this.ctx.ge.removeModel(npc);
      }
      this.npcs = [];

      for (let model of this.models) {
        model.destroy();
        this.ctx.ge.removeModel(model);
      }
      this.models = [];
    }
  }

  switchStageModel() {
    this.destoryModels();
    this.setupPreview();

    this.ctx.ge.camera.rotation = -45;
    this.ctx.ge.camera.targetRotation = 0;
  }

  onPlayerStateChange(player: Player) {
    if (player.state == TofuState.Dead) {
      const another = this.npcs.find((p) => p != player && p.state != TofuState.Dead);
      if (another) {
        this.ctx.ge.camera.follow(another);
      }
    }
  }

  checkConnectivity() {
    this.connectivityChecker.check((ok: boolean) => {
      if (ok) {
        this.isSTUNUnreachable = false;
        this.connectivity.classList.remove("--unreachable");
      } else {
        fetch("/api/status").then((r) => r.json()).then((res) => {
          if (res.stun == "OK") {
            this.isSTUNUnreachable = true;
            this.connectivity.classList.add("--unreachable");
          }
        });
      }
    }, 1500);
  }
}
