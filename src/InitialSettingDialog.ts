import "./InitialSettingDialog.scss";
import html from "./InitialSettingDialog.html?raw";
import type { Context } from "./Context";
import Setting from "./Setting";
import { elementFromHTML, nullAs, bindAttributes } from "./Util";
import applyModalMixin from "./ModalMixin";
import I18n from "./I18n";

type Options = {
  showTerms: boolean;
  closeOnClickOverray: boolean;
};

export default class InitialSettingDialog {
  ctx: Context;
  el: HTMLElement;
  nickname = nullAs<HTMLInputElement>();
  color = nullAs<HTMLInputElement>();
  continue = nullAs<HTMLAnchorElement>();
  terms = nullAs<HTMLAnchorElement>();
  onClickContinue: () => void = () => {};

  constructor(ctx: Context, options: Options = { showTerms: false, closeOnClickOverray: true }) {
    this.ctx = ctx;
    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);
    applyModalMixin(this);

    if (!options.showTerms) {
      this.terms.classList.add("--hidden");
    }

    if (!options.closeOnClickOverray) {
      this.el.classList.add("--disableClickOverray");
    }
  }

  loadSettings() {
    const colorValue = String(this.ctx.setting.color);
    this.color.value = colorValue;
    this.color.style.filter = Setting.filterForColor(colorValue);
    this.color.style.backgroundColor = Setting.backgroundColorForColor(colorValue);
  }

  updateView() {
    if (this.ctx.setting.isNicknameNotSet) {
      this.continue.classList.add("--disabled");
    } else {
      this.continue.classList.remove("--disabled");
    }
  }

  onNameChange(_: Event) {
    this.ctx.setting.nickname = this.nickname.value;
    this.nickname.blur();
    this.updateView();
  }

  onNameKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter") {
      this.onNameChange(e);
    }
  }

  onColorInput(_: Event) {
    this.ctx.setting.color = Number(this.color.value);
    this.color.style.backgroundColor = Setting.backgroundColorForColor(this.color.value);
    this.color.style.filter = Setting.filterForColor(this.color.value);
  }

  show(onClickContinue: () => void) {
    this.loadSettings();
    this.updateView();
    this.nickname.value = "";
    this.terms.innerText = I18n.t("TERMS");

    this.onClickContinue = onClickContinue;
    this.el.classList.remove("--hidden");
  }

  _onClickContinue(_: Event) {
    this.onClickContinue();
    this.el.classList.add("--hidden");
  }
}
