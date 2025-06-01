import "./SettingModal.scss";
import html from "./SettingModal.html?raw";
import { elementFromHTML } from './Util';
import Engine from './Engine';
import Player from "./Player";
import Shot from "./Shot";
import UIView from "./UIView";

export default class SettingModal {
  ge: Engine;
  uiView: UIView;
  el: HTMLElement;

  name: HTMLInputElement;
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

  _player: Player | null = null;
  _shot: Shot | null = null;
  _shown: boolean = false;

  constructor(ge: Engine, uiView: UIView) {
    this.ge = ge;
    this.uiView = uiView;
    this.el = elementFromHTML<HTMLElement>(html);

    this.el.addEventListener("touchmove", (e: TouchEvent) => e.preventDefault());
    this.el.classList.add("--hidden");

    this.name = this.el.querySelector("#setting__name") as HTMLInputElement;
    this.name.value = localStorage.getItem("name") || "noname";
    this.name.addEventListener("change", this.onNameChange.bind(this));
    this.name.addEventListener("keydown", this.onNameKeyDown.bind(this));

    const colorValue = localStorage.getItem("color") || "0";
    this.color = this.el.querySelector("#setting__color") as HTMLInputElement;
    this.color.style.backgroundColor = this.backgroundColorForColor(colorValue);
    this.color.style.filter = this.filterForColor(colorValue);
    this.color.value = colorValue;
    this.color.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.color.addEventListener("input", this.onColorInput.bind(this));

    const playerSpeedValue = localStorage.getItem("player-speed") || "50";
    this.playerSpeedLabel = this.el.querySelector("label[for=setting__playerSpeed]") as HTMLLabelElement;
    this.playerSpeedLabel.innerText = this.playerSpeedLabelText(playerSpeedValue);
    this.playerSpeed = this.el.querySelector("#setting__playerSpeed") as HTMLInputElement;
    this.playerSpeed.value = playerSpeedValue;
    this.playerSpeed.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.playerSpeed.addEventListener("input", this.onPlayerSpeedInput.bind(this));

    const shotSpeedValue = localStorage.getItem("shot-speed") || "50";
    this.shotSpeedLabel = this.el.querySelector("label[for=setting__shotSpeed]") as HTMLLabelElement;
    this.shotSpeedLabel.innerText = this.shotSpeedLabelText(shotSpeedValue);
    this.shotSpeed = this.el.querySelector("#setting__shotSpeed") as HTMLInputElement;
    this.shotSpeed.value = shotSpeedValue;
    this.shotSpeed.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.shotSpeed.addEventListener("input", this.onShotSpeedInput.bind(this));

    const autoFireValue = localStorage.getItem("auto-fire") || "1";
    this.autoFire = this.el.querySelector("#setting__autoFire") as HTMLInputElement;
    this.autoFire.checked = autoFireValue == "1";
    this.autoFire.addEventListener("change", this.onAutoFireChange.bind(this));

    const autoFireIntervalValue = localStorage.getItem("auto-fire-interval") || "125";
    this.autoFireIntervalLabel = this.el.querySelector("label[for=setting__autoFireInterval]") as HTMLLabelElement;
    this.autoFireIntervalLabel.innerText = this.autoFireIntervalLabelText(autoFireIntervalValue);
    this.autoFireInterval = this.el.querySelector("#setting__autoFireInterval") as HTMLInputElement;
    this.autoFireInterval.value = autoFireIntervalValue;
    this.autoFireInterval.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.autoFireInterval.addEventListener("input", this.onAutoFireIntervalInput.bind(this));

    const autoRecoveryValue = localStorage.getItem("auto-recovery") || "1";
    this.autoRecovery = this.el.querySelector("#setting__autoRecovery") as HTMLInputElement;
    this.autoRecovery.checked = autoRecoveryValue == "1";
    this.autoRecovery.addEventListener("change", this.onAutoRecoveryChange.bind(this));

    const autoRecoveryIntervalValue = localStorage.getItem("auto-recovery-interval") || "200";
    this.autoRecoveryIntervalLabel = this.el.querySelector("label[for=setting__autoRecoveryInterval]") as HTMLLabelElement;
    this.autoRecoveryIntervalLabel.innerText = this.autoRecoveryIntervalLabelText(autoRecoveryIntervalValue);
    this.autoRecoveryInterval = this.el.querySelector("#setting__autoRecoveryInterval") as HTMLInputElement;
    this.autoRecoveryInterval.value = autoRecoveryIntervalValue;
    this.autoRecoveryInterval.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.autoRecoveryInterval.addEventListener("input", this.onAutoRecoveryIntervalInput.bind(this));

    this.ge.controller.autoFire = autoFireValue == "1";
    this.ge.controller.autoFireInterval = Number(autoFireIntervalValue);
  }

  onNameChange(_: Event) {
    const n = this.name.value || "noname";
    this._player!.info.name = n;
    this._player!.notifyProfileChange();
    localStorage.setItem("name", n);
    this.name.blur();
  }

  onNameKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter") {
      this.onNameChange(e);
    }
  }

  onColorInput(_: Event) {
    this._player!.hue = Number(this.color.value);
    this._player!.notifyProfileChange();
    this.color.style.backgroundColor = this.backgroundColorForColor(this.color.value);
    this.color.style.filter = this.filterForColor(this.color.value);
    localStorage.setItem("color", this.color.value);
  }

  playerSpeedLabelText(playerSpeedValue: string) {
    return "Player speed: " + playerSpeedValue;
  }

  onPlayerSpeedInput(_: Event) {
    this._player!.speed = Number(this.playerSpeed.value);
    localStorage.setItem("player-speed", this.playerSpeed.value);
    this.playerSpeedLabel.innerText = this.playerSpeedLabelText(this.playerSpeed.value);
  }

  shotSpeedLabelText(shotSpeedValue: string) {
    return "Shot speed: " + shotSpeedValue;
  }

  onShotSpeedInput(_: Event) {
    this._shot!.speed = Number(this.shotSpeed.value);
    localStorage.setItem("shot-speed", this.shotSpeed.value);
    this.shotSpeedLabel.innerText = this.shotSpeedLabelText(this.shotSpeed.value);
  }

  onAutoFireChange(_: Event) {
    const value = this.autoFire.checked ? "1" : "0";
    this.ge.controller.autoFire = value == "1";
    localStorage.setItem("auto-fire", value);
  }

  autoFireIntervalLabelText(autoFireIntervalValue: string) {
    return "Auto fire interval: " + autoFireIntervalValue;
  }

  onAutoFireIntervalInput(_: Event) {
    this.ge.controller.autoFireInterval = Number(this.autoFireInterval.value);
    localStorage.setItem("auto-fire-interval", this.autoFireInterval.value);
    this.autoFireIntervalLabel.innerText = this.autoFireIntervalLabelText(this.autoFireInterval.value);
  }

  onAutoRecoveryChange(_: Event) {
    const value = this.autoRecovery.checked ? "1" : "0";
    this._player!.autoRecovery = value == "1";
    localStorage.setItem("auto-recovery", value);
  }

  autoRecoveryIntervalLabelText(autoRecoveryIntervalValue: string) {
    return "Auto recovery interval: " + autoRecoveryIntervalValue;
  }

  onAutoRecoveryIntervalInput(_: Event) {
    this._player!.autoRecoveryInterval = Number(this.autoRecoveryInterval.value);
    localStorage.setItem("auto-recovery-interval", this.autoRecoveryInterval.value);
    this.autoRecoveryIntervalLabel.innerText = this.autoRecoveryIntervalLabelText(this.autoRecoveryInterval.value);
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

  set player(player: Player) {
    this._player = player;
    player.info.name = this.name.value || "noname";
    player.hue = Number(this.color.value || "0");
    player.speed = Number(this.playerSpeed.value || "80");
  }

  set shot(shot: Shot) {
    this._shot = shot;
    shot.speed = Number(this.shotSpeed.value || "80");
  }

  backgroundColorForColor(c: string) {
    return c == "0" ? "rgb(255, 255, 255)" : "rgb(255, 128, 128)";
  }

  filterForColor(c: string) {
    return c == "0" ? "none" : `hue-rotate(${c}deg)`;
  }
}
