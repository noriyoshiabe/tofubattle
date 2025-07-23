import "./RoomView.scss";
import html from "./RoomView.html?raw";
import { StageID } from "./StageFactory";
import type { ViewController } from "./ViewController";
import SettingModal from "./SettingModal";
import Router, { RedirectError } from "./Router";
import TopViewController from "./TopViewController";
import type { Context } from "./Context";
import SessionFacilitator from "./SessionFacilitator";
import type { SessionFacilitatorObserver } from "./SessionFacilitator";
import { elementFromHTML, nullAs, bindAttributes, suppressMagnifierPopup } from "./Util";

export default class RoomViewController implements ViewController, SessionFacilitatorObserver {
  el: HTMLElement;
  router: Router;
  ctx: Context;
  settingModal: SettingModal;
  fullscreen = nullAs<HTMLElement>();
  facilitator: SessionFacilitator;

  constructor(router: Router, ctx: Context) {
    this.router = router;
    this.ctx = ctx;

    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);
    suppressMagnifierPopup(this.el);

    this.facilitator = new SessionFacilitator(this.ctx, "room");
    this.facilitator.addObserver(this);

    this.settingModal = new SettingModal(this.ctx.ge);
    this.settingModal.hiddenDifficulty = true;
    this.el.appendChild(this.settingModal.el);

    if (!document.documentElement.requestFullscreen) {
      this.fullscreen.classList.add("--hidden");
    }
  }

  onClickFullScreen(_e: Event) {
    document.documentElement.requestFullscreen();
  }

  async viewWillAppear() {
    let roomId;
    if (location.hash.match(/^#./)) {
      roomId = location.hash.substring(1);
    } else {
      throw new RedirectError("/");
    }

    const stageId = new URL(location.href).searchParams.get("s");
    if (!stageId || !StageID.isValid(stageId)) {
      throw new RedirectError(`/room?s=${StageID.Space}#${roomId}`);
    }

    this.el.appendChild(this.ctx.ge.el);
    this.settingModal.hidden = true;

    this.facilitator.stageId = stageId;
    this.facilitator.roomId = roomId;
    this.facilitator.start();
  }

  async viewWillDisappear() {
    this.facilitator.exit();

    if (this.router.next instanceof TopViewController) {
      this.router.next.page = "room";
      this.router.next.stageId = this.facilitator.stageId;
      this.router.next.roomId.value = this.facilitator.roomId;
    }
  }

  onSessionFacilitatorStageIdMismathed(facilitator: SessionFacilitator, stageId: string) {
    this.router.transit(`/room?s=${stageId}#${facilitator.roomId}`, { redirect: true });
  }

  onSessionFacilitatorNoVacancyResponse?(_facilitator: SessionFacilitator) {
    this.router.transit("/");
  }

  onSessionFacilitatorForbiddenResponse?(_facilitator: SessionFacilitator) {
    this.router.transit("/");
  }

  onSessionFacilitatorSessionExit?(_facilitator: SessionFacilitator) {
    this.router.transit("/");
  }
}
