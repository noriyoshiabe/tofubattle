import InformationViewController from "./InformationViewController";
import type { Context } from "./Context";
import Router from "./Router";

import mdEN from "./assets/privacy-policy_en.md?raw";
import mdJA from "./assets/privacy-policy_ja.md?raw";

export default class PrivacyPolicyViewController extends InformationViewController {
  constructor(router: Router, ctx: Context) {
    super(router, ctx, { md: { "en": mdEN, "ja": mdJA }, i18n: true });
  }
}
