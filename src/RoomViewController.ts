import "./RoomView.scss";
import html from "./RoomView.html?raw";
import { StageID } from "./StageFactory";
import type { ViewController } from "./ViewController";
import Router, { RedirectError } from "./Router";
import TopViewController from "./TopViewController";
import type { Context } from "./Context";
import SessionFacilitator from "./SessionFacilitator";
import type { SessionFacilitatorObserver } from "./SessionFacilitator";
import { elementFromHTML, bindAttributes, suppressMagnifierPopup, nullAs, canUseHttpsFuture } from "./Util";
import I18n from "./I18n";
import InitialSettingDialog from "./InitialSettingDialog";

export default class RoomViewController implements ViewController, SessionFacilitatorObserver {
  el: HTMLElement;
  copyURL = nullAs<HTMLAnchorElement>();
  router: Router;
  ctx: Context;
  facilitator: SessionFacilitator;
  initialSettingDialog: InitialSettingDialog;

  constructor(router: Router, ctx: Context) {
    this.router = router;
    this.ctx = ctx;

    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);
    suppressMagnifierPopup(this.el);

    this.facilitator = new SessionFacilitator(this.ctx, "room");
    this.facilitator.addObserver(this);

    this.initialSettingDialog = new InitialSettingDialog(this.ctx, { showTerms: true, closeOnClickOverray: false });
    this.el.appendChild(this.initialSettingDialog.el);

    if (!canUseHttpsFuture()) {
      this.copyURL.classList.add("--hidden");
    }
  }

  get title() {
    return "Room #" + this.facilitator.roomId;
  }

  async viewWillAppear() {
    if (import.meta.env.VITE_MAINTENANCE || import.meta.env.VITE_SYSTEM_FAILURE) {
      throw new RedirectError("/");
    }

    let roomId;
    if (location.hash.match(/^#./)) {
      roomId = location.hash.substring(1);
    } else {
      throw new RedirectError("/");
    }

    const stageId = new URL(location.href).searchParams.get("s");
    if (!stageId || !StageID.isValid(stageId)) {
      throw new RedirectError(`/room/?s=${StageID.Space}#${roomId}`);
    }

    this.el.appendChild(this.ctx.ge.el);

    this.facilitator.stageId = stageId;
    this.facilitator.roomId = roomId;
    this.facilitator.start();

    if (this.ctx.setting.isNicknameNotSet) {
      this.ctx.ge.controller.ignoreKeyEvent = true;
      this.facilitator.sessionView.hidden = true;

      this.initialSettingDialog.show(() => {
        this.ctx.ge.controller.ignoreKeyEvent = false;
        this.facilitator.sessionView.hidden = false;
      });
    }
  }

  async viewWillDisappear() {
    this.facilitator.exit();

    if (this.router.next instanceof TopViewController) {
      this.router.next.page = "room";
      this.router.next.stageId = this.facilitator.stageId;
      this.router.next.roomId.value = this.facilitator.roomId;
    }
  }

  onClickCopyURL(_: Event) {
    if (canUseHttpsFuture()) {
      navigator.clipboard.writeText(location.href).then(() => {
        this.ctx.notification.notice(I18n.t("URL_COPIED"), { timeout: 10000 });
      });
    }
  }

  onSessionFacilitatorStageIdMismathed(facilitator: SessionFacilitator, stageId: string) {
    this.router.transit(`/room/?s=${stageId}#${facilitator.roomId}`, { redirect: true });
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

  onSessionFacilitatorOnSessionTimeout?(_facilitator: SessionFacilitator) {
    this.router.transit("/");
    this.ctx.notification.notice(I18n.t("SESSION_TIMEOUT"));
  }

  onSessionFacilitatorClouldNotEstablishWebRTCConnection?(_facilitator: SessionFacilitator) {
    this.router.transit("/");
    this.ctx.notification.notice(I18n.t("ClOULD_NOT_ESTABLISH_WEBRTC_CONNECTION"), { timeout: 15000 });
  }
}
