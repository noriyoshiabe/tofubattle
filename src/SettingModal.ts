import "./SettingModal.scss";
import html from "./SettingModal.html?raw";
import { elementFromHTML } from "./Util";
import type { Context } from "./Context";
import Setting from "./Setting";
import { nullAs, bindAttributes } from "./Util";

export default class SettingModal {
  ctx: Context;
  el: HTMLElement;
  overlay = nullAs<HTMLElement>();
  gear = nullAs<HTMLElement>();

  nickname = nullAs<HTMLInputElement>();
  color = nullAs<HTMLInputElement>();

  difficulty = nullAs<HTMLElement>();
  difficultyEasy = nullAs<HTMLInputElement>();
  difficultyNormal = nullAs<HTMLInputElement>();
  difficultyHard = nullAs<HTMLInputElement>();

  _hidden: boolean = true;

  constructor(ctx: Context) {
    this.ctx = ctx;
    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);

    const buttonEvent = "ontouchstart" in window ? "touchstart" : "mousedown";
    this.gear.addEventListener(buttonEvent, this.toggleSettingModal.bind(this), { passive: true });

    this.el.classList.add("--hidden");
    this.overlay.classList.add("--hidden");
  }

  loadSettings() {
    this.nickname.value = this.ctx.setting.nickname;

    const colorValue = String(this.ctx.setting.color);
    this.color.value = colorValue;
    this.color.style.filter = Setting.filterForColor(colorValue);
    this.color.style.backgroundColor = Setting.backgroundColorForColor(colorValue);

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

  set hidden(hidden: boolean) {
    this._hidden = hidden;

    if (hidden) {
      this.overlay.classList.add("--hidden");
      this.gear.classList.remove("--active");
    } else {
      this.loadSettings();

      this.overlay.classList.remove("--hidden");
      this.gear.classList.add("--active");
    }
  }

  get hidden() {
    return this._hidden;
  }

  toggleSettingModal(_: Event) {
    this.hidden = !this.hidden;
  }

  onClickClose(_: Event) {
    this.hidden = true;
  }
}
