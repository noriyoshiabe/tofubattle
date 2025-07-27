import "./InitialSettingDialog.scss";
import html from "./InitialSettingDialog.html?raw";
import { elementFromHTML } from "./Util";
import type { Context } from "./Context";
import Setting from "./Setting";
import { nullAs, bindAttributes } from "./Util";
import applyModalMixin from "./ModalMixin";

export default class InitialSettingDialog {
  ctx: Context;
  el: HTMLElement;
  nickname = nullAs<HTMLInputElement>();
  color = nullAs<HTMLInputElement>();
  continue = nullAs<HTMLAnchorElement>();
  onClickContinue: () => void = () => {};

  constructor(ctx: Context) {
    this.ctx = ctx;
    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);
    applyModalMixin(this);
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

    this.onClickContinue = onClickContinue;
    this.el.classList.remove("--hidden");
  }

  _onClickContinue(_: Event) {
    this.onClickContinue();
    this.el.classList.add("--hidden");
  }

  _onClickOverlay(e: Event) {
    if (e.target == this.el) {
      this.el.classList.add("--hidden");
    }
  }
}
