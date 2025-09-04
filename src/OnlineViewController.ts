import "./OnlineView.scss";
import html from "./OnlineView.html?raw";
import { StageID } from "./StageFactory";
import type { ViewController } from "./ViewController";
import Router, { RedirectError } from "./Router";
import TopViewController from "./TopViewController";
import type { Context } from "./Context";
import SessionFacilitator from "./SessionFacilitator";
import type { SessionFacilitatorObserver } from "./SessionFacilitator";
import { elementFromHTML, bindAttributes, suppressMagnifierPopup } from "./Util";
import I18n from "./I18n";

export default class OnlineViewController implements ViewController, SessionFacilitatorObserver {
  el: HTMLElement;
  router: Router;
  ctx: Context;
  facilitator: SessionFacilitator;

  constructor(router: Router, ctx: Context) {
    this.router = router;
    this.ctx = ctx;

    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);
    suppressMagnifierPopup(this.el);

    this.facilitator = new SessionFacilitator(this.ctx, "online");
    this.facilitator.addObserver(this);
  }

  get title() {
    return "Online";
  }

  async viewWillAppear() {
    if (import.meta.env.VITE_MAINTENANCE || import.meta.env.VITE_SYSTEM_FAILURE) {
      throw new RedirectError("/");
    }

    let roomId = "";
    if (location.hash.match(/^#./)) {
      roomId = location.hash.substring(1);
    }

    const stageId = new URL(location.href).searchParams.get("s");
    if (!stageId || !StageID.isValid(stageId)) {
      throw new RedirectError(`/online/?s=${StageID.Space}${location.hash}`);
    }

    this.el.appendChild(this.ctx.ge.el);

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
    this.router.transit(`/online/?s=${stageId}${location.hash}`, { redirect: true });
  }

  onSessionFacilitatorMatchResponse?(facilitator: SessionFacilitator, roomId: string) {
    this.router.replace(`/online/?s=${facilitator.stageId}#${roomId}`);
  }

  onSessionFacilitatorMatchFinishResponse?(facilitator: SessionFacilitator) {
    this.router.replace(`/online/?s=${facilitator.stageId}`);
  }

  onSessionFacilitatorNoVacancyResponse?(facilitator: SessionFacilitator) {
    this.router.replace(`/online/?s=${facilitator.stageId}`);
  }

  onSessionFacilitatorForbiddenResponse?(facilitator: SessionFacilitator) {
    this.router.replace(`/online/?s=${facilitator.stageId}`);
  }

  onSessionFacilitatorSessionExit?(_facilitator: SessionFacilitator) {
    this.router.transit("/");
  }

  onSessionFacilitatorOnSessionTimeout?(_facilitator: SessionFacilitator) {
    this.router.transit("/");
    this.ctx.notification.notice(I18n.t("SESSION_TIMEOUT"));
  }

  onSessionFacilitatorClouldNotEstablishWebRTCConnection?(_facilitator: SessionFacilitator) {
    this.router.transit("/");
    this.ctx.notification.notice(I18n.t("ClOULD_NOT_ESTABLISH_WEBRTC_CONNECTION"), { timeout: 15000 });
  }
}
