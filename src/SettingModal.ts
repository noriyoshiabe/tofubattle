import "./SettingModal.scss";
import html from "./SettingModal.html?raw";
import type { Context } from "./Context";
import Setting from "./Setting";
import { elementFromHTML, nullAs, bindAttributes } from "./Util";
import applyModalMixin from "./ModalMixin";

export default class SettingModal {
  ctx: Context;
  el: HTMLElement;

  nickname = nullAs<HTMLInputElement>();
  color = nullAs<HTMLInputElement>();

  difficulty = nullAs<HTMLElement>();
  difficultyEasy = nullAs<HTMLInputElement>();
  difficultyNormal = nullAs<HTMLInputElement>();
  difficultyHard = nullAs<HTMLInputElement>();

  opponents1 = nullAs<HTMLInputElement>();
  opponents2 = nullAs<HTMLInputElement>();
  opponents3 = nullAs<HTMLInputElement>();

  constructor(ctx: Context) {
    this.ctx = ctx;
    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);
    applyModalMixin(this);
  }

  loadSettings() {
    this.nickname.value = this.ctx.setting.nickname;

    const colorValue = String(this.ctx.setting.color);
    this.color.value = colorValue;
    this.color.style.filter = Setting.filterForColor(colorValue);
    this.color.style.backgroundColor = Setting.backgroundColorForColor(colorValue);
  }

  updateView() {
    switch (this.ctx.setting.difficulty) {
    case "easy":
      this.difficultyEasy.checked = true;
      break;
    case "normal":
      this.difficultyNormal.checked = true;
      break;
    case "hard":
      this.difficultyHard.checked = true;
      break;
    }

    switch (this.ctx.setting.opponents) {
    case 1:
      this.opponents1.checked = true;
      break;
    case 2:
      this.opponents2.checked = true;
      break;
    default:
      this.opponents3.checked = true;
      break;
    }
  }

  onNameChange(_: Event) {
    this.ctx.setting.nickname = this.nickname.value;
    this.nickname.blur();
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

  onDifficultyChange(e: InputEvent) {
    this.ctx.setting.difficulty = (e.target as HTMLInputElement).value;
  }

  onOpponentsChange(e: InputEvent) {
    this.ctx.setting.opponents = Number((e.target as HTMLInputElement).value);
  }

  show() {
    this.loadSettings();
    this.updateView();
    this.el.classList.remove("--hidden");
  }

  onClickClose(_: Event) {
    this.el.classList.add("--hidden");
  }
}
