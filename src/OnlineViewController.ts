import "./OnlineView.scss";
import html from "./OnlineView.html?raw";
import { StageID } from "./StageFactory";
import type { ViewController } from "./ViewController";
import SettingModal from "./SettingModal";
import Router, { RedirectError } from "./Router";
import TopViewController from "./TopViewController";
import type { Context } from "./Context";
import SessionFacilitator from "./SessionFacilitator";
import type { SessionFacilitatorObserver } from "./SessionFacilitator";
import { elementFromHTML, nullAs, bindAttributes, suppressMagnifierPopup } from "./Util";

export default class OnlineViewController implements ViewController, SessionFacilitatorObserver {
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

    this.facilitator = new SessionFacilitator(this.ctx, "online");
    this.facilitator.addObserver(this);

    this.settingModal = new SettingModal(this.ctx.ge);
    this.el.appendChild(this.settingModal.el);

    if (!document.documentElement.requestFullscreen) {
      this.fullscreen.classList.add("--hidden");
    }
  }

  onClickFullScreen(_e: Event) {
    document.documentElement.requestFullscreen();
  }

  async viewWillAppear() {
    let roomId = "";
    if (location.hash.match(/^#./)) {
      roomId = location.hash.substring(1);
    }

    const stageId = new URL(location.href).searchParams.get("s");
    if (!stageId || !StageID.isValid(stageId)) {
      throw new RedirectError(`/online?s=${StageID.Space}${location.hash}`);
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
      this.router.next.stageId = this.facilitator.stageId;
    }
  }

  onSessionFacilitatorStageIdMismathed(_facilitator: SessionFacilitator, stageId: string) {
    this.router.transit(`/online?s=${stageId}${location.hash}`, { redirect: true });
  }

  onSessionFacilitatorMatchResponse?(facilitator: SessionFacilitator, roomId: string) {
    this.router.replace(`/online?s=${facilitator.stageId}#${roomId}`);
  }

  onSessionFacilitatorMatchFinishResponse?(facilitator: SessionFacilitator) {
    this.router.replace(`/online?s=${facilitator.stageId}`);
  }

  onSessionFacilitatorNoVacancyResponse?(facilitator: SessionFacilitator) {
    this.router.replace(`/online?s=${facilitator.stageId}`);
  }

  onSessionFacilitatorForbiddenResponse?(facilitator: SessionFacilitator) {
    this.router.replace(`/online?s=${facilitator.stageId}`);
  }

  onSessionFacilitatorSessionExit?(_facilitator: SessionFacilitator) {
    this.router.transit("/");
  }
}
