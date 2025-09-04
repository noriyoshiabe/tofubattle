import "./SandboxView.scss";
import html from "./SandboxView.html?raw";
import { StageID } from "./StageFactory";
import type { ViewController } from "./ViewController";
import Router, { RedirectError } from "./Router";
import TopViewController from "./TopViewController";
import type { Context } from "./Context";
import SessionFacilitator from "./SessionFacilitator";
import type { SessionFacilitatorObserver } from "./SessionFacilitator";
import { elementFromHTML, bindAttributes, suppressMagnifierPopup } from "./Util";

export default class SandboxViewController implements ViewController, SessionFacilitatorObserver {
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

    this.facilitator = new SessionFacilitator(this.ctx, "sandbox");
    this.facilitator.addObserver(this);
  }

  get title() {
    return "Sandbox";
  }

  async viewWillAppear() {
    const stageId = new URL(location.href).searchParams.get("s");
    if (!stageId || !StageID.isValid(stageId)) {
      throw new RedirectError(`/sandbox/?s=${StageID.Space}`);
    }

    this.el.appendChild(this.ctx.ge.el);

    this.facilitator.stageId = stageId;
    this.facilitator.start();
  }

  async viewWillDisappear() {
    this.facilitator.exit();

    if (this.router.next instanceof TopViewController) {
      this.router.next.stageId = this.facilitator.stageId;
    }
  }

  onSessionFacilitatorSessionExit?(_facilitator: SessionFacilitator) {
    this.router.transit("/");
  }
}
