import InformationViewController from "./InformationViewController";
import type { Context } from "./Context";
import Router from "./Router";

import md from "./assets/about.md?raw";

export default class AboutViewController extends InformationViewController {
  constructor(router: Router, ctx: Context) {
    super(router, ctx, { md: { "ja": md, "en": md }, i18n: false });
  }
}
