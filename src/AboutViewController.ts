import "./AboutView.scss";
import InformationViewController from "./InformationViewController";
import type { Context } from "./Context";
import Router from "./Router";

import md from "./assets/about.md?raw";
import logoImgUrl from "./assets/logo.svg";
import { nullAs, bindAttributes } from "./Util";

export default class AboutViewController extends InformationViewController {
  logo = nullAs<HTMLImageElement>();
  version = nullAs<HTMLElement>();

  constructor(router: Router, ctx: Context) {
    super(router, ctx, { md: { "ja": md, "en": md }, i18n: false });
    this.el.classList.add("AboutView");
  }

  get title() {
    return "About Tofu";
  }

  async viewWillAppear() {
    await super.viewWillAppear();
    bindAttributes(this, this.el);

    this.logo.src = logoImgUrl;
    this.version.innerText = "Version " + __VERSION__;
  }  
}
