import { marked } from "marked";
import "./TermsView.scss";
import html from "./TermsView.html?raw";
import type { ViewController } from "./ViewController";
import { elementFromHTML, nullAs, bindAttributes } from "./Util";
import type { Context } from "./Context";
import Router from "./Router";
import I18n from "./I18n";
import type { Lang } from "./I18n";
import LanguageSwitcher from "./LanguageSwitcher";

import mdJA from "./assets/terms_ja.md?raw";
import mdEN from "./assets/terms_en.md?raw";

const md = {
  "ja": mdJA,
  "en": mdEN,
};

export default class TermsViewController implements ViewController {
  el: HTMLElement;
  content = nullAs<HTMLElement>();
  languageSwitcher: LanguageSwitcher;

  constructor(_router: Router, _ctx: Context) {
    this.el = elementFromHTML(html);
    bindAttributes(this, this.el);

    this.languageSwitcher = new LanguageSwitcher();
    this.languageSwitcher.onSwitch = this.onSwitchLang.bind(this);
    this.languageSwitcher.el.classList.add("languageSW");
    this.el.appendChild(this.languageSwitcher.el);
  }

  async viewWillAppear() {
    this.languageSwitcher.updateView();
    this.content.innerHTML = marked(md[I18n.lang]) as string;
  }

  onSwitchLang(lang: Lang) {
    this.content.innerHTML = marked(md[lang]) as string;
  }
}
