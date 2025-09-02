import InformationViewController from "./InformationViewController";
import type { Context } from "./Context";
import Router from "./Router";
import I18n from "./I18n";

import mdEN from "./assets/privacy-policy_en.md?raw";
import mdJA from "./assets/privacy-policy_ja.md?raw";

export default class PrivacyPolicyViewController extends InformationViewController {
  constructor(router: Router, ctx: Context) {
    super(router, ctx, { md: { "en": mdEN, "ja": mdJA }, i18n: true });
  }

  get title() {
    return I18n.t("HTML_TITLE_PRIVACY_POLICY");
  }
}
