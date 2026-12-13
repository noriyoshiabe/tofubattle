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
import ReleaseNotesViewController from "./ReleaseNotesViewController";
import NotFoundViewController from "./NotFoundViewController";
import DebugViewController from "./DebugViewController";
import { createContext } from "./Context";
import { isMobile } from "./Util";

const ctx = createContext();

const router = new Router();

router.routes["/"] = new TopViewController(router, ctx);
router.routes["/online/"] = new OnlineViewController(router, ctx);
router.routes["/room/"] = new RoomViewController(router, ctx);
router.routes["/sandbox/"] = new SandboxViewController(router, ctx);
router.routes["/about/"] = new AboutViewController(router, ctx);
router.routes["/release-notes/"] = new ReleaseNotesViewController(router, ctx);
router.routes["/privacy/"] = new PrivacyPolicyViewController(router, ctx);
router.routes["/terms/"] = new TermsViewController(router, ctx);
router.routes["/third-party-licenses/"] = new ThirdPartyLicensesViewController(router, ctx);
router.routes["/support/"] = new SupportViewController(router, ctx);
router.routes["*"] = new NotFoundViewController(router, ctx);

if (import.meta.env.VITE_DEBUG_VIEW) {
  router.routes["/debug/"] = new DebugViewController(router, ctx);
}

// iOS Safari keeps its toolbar collapsed after rotating to landscape only when both hold:
// - the page overflows the viewport right after the rotation, which makes Safari collapse it.
//   The height is therefore written in px and updated on resize, so it keeps the previous
//   orientation's height until the resize event. With 100dvh, the page shrinks together with
//   the rotation.
// - the page is still scrollable afterwards. Otherwise Safari brings the toolbar back, since
//   scrolling is the only way to reveal it again. Hence the extra 1px, which is left out on PCs
//   so that the page does not scroll with the wheel or arrow keys.
const extraPageHeight = isMobile() ? 1 : 0;
function updatePageHeight() {
  document.body.style.height = window.innerHeight + extraPageHeight + "px";
}
window.addEventListener("resize", updatePageHeight);
updatePageHeight();

router.start();

import Toast from "./Toast";
const toast = new Toast(ctx);
document.body.appendChild(toast.el);

import Session from "./Session";
Session.cleanupOldSessions();

import I18n from "./I18n";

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
