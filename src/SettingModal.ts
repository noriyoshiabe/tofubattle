import "./SettingModal.scss";
import html from "./SettingModal.html?raw";
import { elementFromHTML } from "./Util";
import Engine from "./Engine";
import { nullAs, bindAttributes } from "./Util";

export default class SettingModal {
  ge: Engine;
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

  constructor(ge: Engine) {
    this.ge = ge;
    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);

    const buttonEvent = "ontouchstart" in window ? "touchstart" : "mousedown";
    this.gear.addEventListener(buttonEvent, this.toggleSettingModal.bind(this), { passive: true });

    this.el.classList.add("--hidden");
    this.overlay.classList.add("--hidden");

    this.loadSettings();
  }

  loadSettings() {
    this.nickname.value = this.ge.setting.nickname;

    const colorValue = String(this.ge.setting.color);
    this.color.value = colorValue;
    this.color.style.filter = this.filterForColor(colorValue);
    this.color.style.backgroundColor = this.backgroundColorForColor(colorValue);

    switch (this.ge.setting.difficulty) {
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
    this.ge.setting.nickname = this.nickname.value;
    this.nickname.blur();
  }

  onNameKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter") {
      this.onNameChange(e);
    }
  }

  onColorInput(_: Event) {
    this.ge.setting.color = Number(this.color.value);
    this.color.style.backgroundColor = this.backgroundColorForColor(this.color.value);
    this.color.style.filter = this.filterForColor(this.color.value);
  }

  onDifficultyChange(e: InputEvent) {
    this.ge.setting.difficulty = (e.target as HTMLInputElement).value;
  }

  backgroundColorForColor(c: string) {
    return c == "0" ? "rgb(255, 255, 255)" : "rgb(255, 128, 128)";
  }

  filterForColor(c: string) {
    return c == "0" ? "none" : `hue-rotate(${c}deg)`;
  }

  set hidden(hidden: boolean) {
    this._hidden = hidden;

    if (hidden) {
      this.overlay.classList.add("--hidden");
      this.gear.classList.remove("--active");

      this.ge.controller.ignoreKeyEvent = false;
    } else {
      this.overlay.classList.remove("--hidden");
      this.gear.classList.add("--active");

      this.ge.controller.ignoreKeyEvent = true;
    }
  }

  get hidden() {
    return this._hidden;
  }

  set hiddenDifficulty(hidden: boolean) {
    if (hidden) {
      this.difficulty.classList.add("--hidden");
    } else {
      this.difficulty.classList.remove("--hidden");
    }
  }

  get hiddenDifficulty() {
    return this.difficulty.classList.contains("--hidden");
  }

  toggleSettingModal(_: Event) {
    this.hidden = !this.hidden;
  }

  onClickClose(_: Event) {
    this.hidden = true;
  }
}
