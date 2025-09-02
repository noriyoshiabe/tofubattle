import InformationViewController from "./InformationViewController";
import type { Context } from "./Context";
import Router from "./Router";
import I18n from "./I18n";

import mdEN from "./assets/webrtc_en.md?raw";
import mdJA from "./assets/webrtc_ja.md?raw";

export default class WebRTCViewController extends InformationViewController {
  constructor(router: Router, ctx: Context) {
    super(router, ctx, { md: { "en": mdEN, "ja": mdJA }, i18n: true });
  }

  get title() {
    return I18n.t("HTML_TITLE_WEBRTC");
  }
}
