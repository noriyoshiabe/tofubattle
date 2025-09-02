import InformationViewController from "./InformationViewController";
import type { Context } from "./Context";
import Router from "./Router";

import md from "./assets/third-party-licenses.md?raw";

export default class ThirdPartyLicensesViewController extends InformationViewController {
  constructor(router: Router, ctx: Context) {
    super(router, ctx, { md: { "ja": md, "en": md }, i18n: false });
  }

  get title() {
    return "Third Party Licenses";
  }
}
