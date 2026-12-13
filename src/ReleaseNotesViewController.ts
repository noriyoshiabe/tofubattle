import InformationViewController from "./InformationViewController";
import type { Context } from "./Context";
import Router from "./Router";
import I18n from "./I18n";

import mdEN from "./assets/release-notes_en.md?raw";
import mdJA from "./assets/release-notes_ja.md?raw";

export default class ReleaseNotesViewController extends InformationViewController {
  constructor(router: Router, ctx: Context) {
    super(router, ctx, { md: { "en": mdEN, "ja": mdJA }, i18n: true });
  }

  get title() {
    return I18n.t("HTML_TITLE_RELEASE_NOTES");
  }
}
