import { marked } from "marked";
import "./InformationView.scss";
import html from "./InformationView.html?raw";
import type { ViewController } from "./ViewController";
import { elementFromHTML, nullAs, bindAttributes } from "./Util";
import type { Context } from "./Context";
import Router from "./Router";
import I18n from "./I18n";
import type { Lang } from "./I18n";
import LanguageSwitcher from "./LanguageSwitcher";

export default abstract class InformationViewController implements ViewController {
  el: HTMLElement;
  content = nullAs<HTMLElement>();
  back = nullAs<HTMLAnchorElement>();
  md: Record<Lang, string>;
  languageSwitcher?: LanguageSwitcher;

  constructor(_router: Router, _ctx: Context, options: { md: Record<Lang, string>; i18n: boolean }) {
    this.el = elementFromHTML(html);
    bindAttributes(this, this.el);

    this.md = options.md;

    if (options.i18n) {
      this.languageSwitcher = new LanguageSwitcher();
      this.languageSwitcher.onSwitch = this.onSwitchLang.bind(this);
      this.languageSwitcher.el.classList.add("languageSW");
      this.el.appendChild(this.languageSwitcher.el);
    }
  }

  async viewWillAppear() {
    this.back.innerText = I18n.t("BACK_TO_TOP_PAGE");
    this.languageSwitcher?.updateView();
    this.content.innerHTML = marked(this.md[I18n.lang]) as string;
  }

  onSwitchLang(lang: Lang) {
    this.back.innerText = I18n.t("BACK_TO_TOP_PAGE");
    this.content.innerHTML = marked(this.md[lang]) as string;
  }
}
