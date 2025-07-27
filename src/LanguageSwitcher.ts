import "./LanguageSwitcher.scss";
import html from "./LanguageSwitcher.html?raw";
import { elementFromHTML, nullAs, bindAttributes } from "./Util";
import I18n from "./I18n";
import type { Lang } from "./I18n";

export default class LanguageSwitcher {
  el: HTMLElement;
  en = nullAs<HTMLAnchorElement>();
  ja = nullAs<HTMLAnchorElement>();
  onSwitch: (lang: Lang) => void = (_: Lang) => {};

  constructor() {
    this.el = elementFromHTML<HTMLElement>(html);
    bindAttributes(this, this.el);
  }

  updateView() {
    switch (I18n.lang) {
    case "en":
      this.en.classList.add("--active");
      this.ja.classList.remove("--active");
      break;
    case "ja":
      this.ja.classList.add("--active");
      this.en.classList.remove("--active");
      break;
    }
  }

  onClickEN(_: Event) {
    I18n.lang = "en";
    this.updateView();
    this.onSwitch(I18n.lang);
  }

  onClickJA(_: Event) {
    I18n.lang = "ja";
    this.updateView();
    this.onSwitch(I18n.lang);
  }
}
