import "./SettingModal.scss";
import html from "./SettingModal.html?raw";
import { elementFromHTML } from './Util';
import Engine from './Engine';
import UIView from "./UIView";

export default class SettingModal {
  ge: Engine;
  uiView: UIView;
  el: HTMLElement;

  nickname: HTMLInputElement;
  color: HTMLInputElement;
  playerSpeed: HTMLInputElement;
  playerSpeedLabel: HTMLLabelElement;
  shotSpeed: HTMLInputElement;
  shotSpeedLabel: HTMLLabelElement;
  autoFire: HTMLInputElement;
  autoFireInterval: HTMLInputElement;
  autoFireIntervalLabel: HTMLLabelElement;
  autoRecovery: HTMLInputElement;
  autoRecoveryInterval: HTMLInputElement;
  autoRecoveryIntervalLabel: HTMLLabelElement;

  _shown: boolean = false;

  constructor(ge: Engine, uiView: UIView) {
    this.ge = ge;
    this.uiView = uiView;
    this.el = elementFromHTML<HTMLElement>(html);

    this.el.addEventListener("touchmove", (e: TouchEvent) => e.preventDefault());
    this.el.classList.add("--hidden");

    this.nickname = this.el.querySelector("#setting__nickname") as HTMLInputElement;
    this.nickname.value = this.ge.setting.nickname;
    this.nickname.addEventListener("change", this.onNameChange.bind(this));
    this.nickname.addEventListener("keydown", this.onNameKeyDown.bind(this));

    const colorValue = String(this.ge.setting.color);
    this.color = this.el.querySelector("#setting__color") as HTMLInputElement;
    this.color.style.backgroundColor = this.backgroundColorForColor(colorValue);
    this.color.style.filter = this.filterForColor(colorValue);
    this.color.value = colorValue;
    this.color.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.color.addEventListener("input", this.onColorInput.bind(this));

    const playerSpeedValue = String(this.ge.setting.playerSpeed);
    this.playerSpeedLabel = this.el.querySelector("label[for=setting__playerSpeed]") as HTMLLabelElement;
    this.playerSpeedLabel.innerText = this.playerSpeedLabelText(playerSpeedValue);
    this.playerSpeed = this.el.querySelector("#setting__playerSpeed") as HTMLInputElement;
    this.playerSpeed.value = playerSpeedValue;
    this.playerSpeed.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.playerSpeed.addEventListener("input", this.onPlayerSpeedInput.bind(this));

    const shotSpeedValue = String(this.ge.setting.shotSpeed);
    this.shotSpeedLabel = this.el.querySelector("label[for=setting__shotSpeed]") as HTMLLabelElement;
    this.shotSpeedLabel.innerText = this.shotSpeedLabelText(shotSpeedValue);
    this.shotSpeed = this.el.querySelector("#setting__shotSpeed") as HTMLInputElement;
    this.shotSpeed.value = shotSpeedValue;
    this.shotSpeed.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.shotSpeed.addEventListener("input", this.onShotSpeedInput.bind(this));

    const autoFireValue = this.ge.setting.autoFire ? "1" : "0";
    this.autoFire = this.el.querySelector("#setting__autoFire") as HTMLInputElement;
    this.autoFire.checked = autoFireValue == "1";
    this.autoFire.addEventListener("change", this.onAutoFireChange.bind(this));

    const autoFireIntervalValue = String(this.ge.setting.autoFireInterval);
    this.autoFireIntervalLabel = this.el.querySelector("label[for=setting__autoFireInterval]") as HTMLLabelElement;
    this.autoFireIntervalLabel.innerText = this.autoFireIntervalLabelText(autoFireIntervalValue);
    this.autoFireInterval = this.el.querySelector("#setting__autoFireInterval") as HTMLInputElement;
    this.autoFireInterval.value = autoFireIntervalValue;
    this.autoFireInterval.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.autoFireInterval.addEventListener("input", this.onAutoFireIntervalInput.bind(this));

    const autoRecoveryValue = this.ge.setting.autoRecovery ? "1" : "0";
    this.autoRecovery = this.el.querySelector("#setting__autoRecovery") as HTMLInputElement;
    this.autoRecovery.checked = autoRecoveryValue == "1";
    this.autoRecovery.addEventListener("change", this.onAutoRecoveryChange.bind(this));

    const autoRecoveryIntervalValue = String(this.ge.setting.autoRecoveryInterval);
    this.autoRecoveryIntervalLabel = this.el.querySelector("label[for=setting__autoRecoveryInterval]") as HTMLLabelElement;
    this.autoRecoveryIntervalLabel.innerText = this.autoRecoveryIntervalLabelText(autoRecoveryIntervalValue);
    this.autoRecoveryInterval = this.el.querySelector("#setting__autoRecoveryInterval") as HTMLInputElement;
    this.autoRecoveryInterval.value = autoRecoveryIntervalValue;
    this.autoRecoveryInterval.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.autoRecoveryInterval.addEventListener("input", this.onAutoRecoveryIntervalInput.bind(this));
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

  backgroundColorForColor(c: string) {
    return c == "0" ? "rgb(255, 255, 255)" : "rgb(255, 128, 128)";
  }

  filterForColor(c: string) {
    return c == "0" ? "none" : `hue-rotate(${c}deg)`;
  }

  onPlayerSpeedInput(_: Event) {
    this.ge.setting.playerSpeed = Number(this.playerSpeed.value);
    this.playerSpeedLabel.innerText = this.playerSpeedLabelText(this.playerSpeed.value);
  }

  playerSpeedLabelText(playerSpeedValue: string) {
    return "Player speed: " + playerSpeedValue;
  }

  onShotSpeedInput(_: Event) {
    this.ge.setting.shotSpeed = Number(this.shotSpeed.value);
    this.shotSpeedLabel.innerText = this.shotSpeedLabelText(this.shotSpeed.value);
  }

  shotSpeedLabelText(shotSpeedValue: string) {
    return "Shot speed: " + shotSpeedValue;
  }

  onAutoFireChange(_: Event) {
    this.ge.setting.autoFire = this.autoFire.value == "1";
  }

  onAutoFireIntervalInput(_: Event) {
    this.ge.setting.autoFireInterval = Number(this.autoFireInterval.value);
    this.autoFireIntervalLabel.innerText = this.autoFireIntervalLabelText(this.autoFireInterval.value);
  }

  autoFireIntervalLabelText(autoFireIntervalValue: string) {
    return "Auto fire interval: " + autoFireIntervalValue;
  }

  onAutoRecoveryChange(_: Event) {
    this.ge.setting.autoRecovery = this.autoRecovery.value == "1";
  }

  onAutoRecoveryIntervalInput(_: Event) {
    this.ge.setting.autoRecoveryInterval = Number(this.autoRecoveryInterval.value);
    this.autoRecoveryIntervalLabel.innerText = this.autoRecoveryIntervalLabelText(this.autoRecoveryInterval.value);
  }

  autoRecoveryIntervalLabelText(autoRecoveryIntervalValue: string) {
    return "Auto recovery interval: " + autoRecoveryIntervalValue;
  }

  set shown(shown: boolean) {
    this._shown = shown;

    if (shown) {
      this.el.classList.remove("--hidden");
      this.ge.controller.ignoreKeyEvent = true;
    } else {
      this.el.classList.add("--hidden");
      this.ge.controller.ignoreKeyEvent = false;
    }
  }

  get shown() {
    return this._shown;
  }
}
