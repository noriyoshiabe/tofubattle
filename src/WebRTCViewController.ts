import InformationViewController from "./InformationViewController";
import type { Context } from "./Context";
import Router from "./Router";

import mdEN from "./assets/webrtc_en.md?raw";
import mdJA from "./assets/webrtc_ja.md?raw";

export default class WebRTCViewController extends InformationViewController {
  constructor(router: Router, ctx: Context) {
    super(router, ctx, { md: { "en": mdEN, "ja": mdJA }, i18n: true });
  }
}
