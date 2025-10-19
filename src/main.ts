import "./main.scss";
import Router from "./Router";
import TopViewController from "./TopViewController";
import OnlineViewController from "./OnlineViewController";
import RoomViewController from "./RoomViewController";
import SandboxViewController from "./SandboxViewController";
import AboutViewController from "./AboutViewController";
import PrivacyPolicyViewController from "./PrivacyPolicyViewController";
import TermsViewController from "./TermsViewController";
import SupportViewController from "./SupportViewController";
import ThirdPartyLicensesViewController from "./ThirdPartyLicensesViewController";
import WebRTCViewController from "./WebRTCViewController";
import NotFoundViewController from "./NotFoundViewController";
import DebugViewController from "./DebugViewController";
import { createContext } from "./Context";

const ctx = createContext();

const router = new Router();

router.routes["/"] = new TopViewController(router, ctx);
router.routes["/online/"] = new OnlineViewController(router, ctx);
router.routes["/room/"] = new RoomViewController(router, ctx);
router.routes["/sandbox/"] = new SandboxViewController(router, ctx);
router.routes["/about/"] = new AboutViewController(router, ctx);
router.routes["/webrtc/"] = new WebRTCViewController(router, ctx);
router.routes["/privacy/"] = new PrivacyPolicyViewController(router, ctx);
router.routes["/terms/"] = new TermsViewController(router, ctx);
router.routes["/third-party-licenses/"] = new ThirdPartyLicensesViewController(router, ctx);
router.routes["/support/"] = new SupportViewController(router, ctx);
router.routes["*"] = new NotFoundViewController(router, ctx);

if (import.meta.env.VITE_DEBUG_VIEW) {
  router.routes["/debug/"] = new DebugViewController(router, ctx);
}

router.start();

import Toast from "./Toast";
const toast = new Toast(ctx);
document.body.appendChild(toast.el);

import Session from "./Session";
Session.cleanupOldSessions();

import { isPC } from "./Util";
import I18n from "./I18n";

if (isPC())  {
  ctx.notification.notice(I18n.t("PC_BROWSER_IS_NOT_RECCOMENDED"), { timeout: 0 });
}

I18n.addObserver({ onChangeLang: () => router.setHTMLTitle() });

import { errorReporting } from "./Util";
errorReporting({ url: ctx.srv.apiURL + "/api/error", service: "frontend", version: __VERSION__, user: Session.deviceId });

import Analytics from "./Analytics";

document.addEventListener("DOMContentLoaded", () => {
  Analytics.postEvent("load");
});

router.addObserver({
  onAfterTransit() {
    Analytics.postEvent("transit");
  },
  onAfterReplace() {
    Analytics.postEvent("replace");
  },
});
