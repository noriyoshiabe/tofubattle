import InformationViewController from "./InformationViewController";
import type { Context } from "./Context";
import Router from "./Router";

import mdJA from "./assets/terms_ja.md?raw";
import mdEN from "./assets/terms_en.md?raw";

export default class TermsViewController extends InformationViewController {
  constructor(router: Router, ctx: Context) {
    super(router, ctx, { md: { "ja": mdJA, "en": mdEN }, i18n: true });
  }
}
