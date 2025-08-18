import InformationViewController from "./InformationViewController";
import "./TermsView.scss";
import type { Context } from "./Context";
import Router from "./Router";

import mdEN from "./assets/terms_en.md?raw";
import mdJA from "./assets/terms_ja.md?raw";

export default class TermsViewController extends InformationViewController {
  constructor(router: Router, ctx: Context) {
    super(router, ctx, { md: { "en": mdEN, "ja": mdJA }, i18n: true });

    this.el.classList.add("TermsView");
  }
}
