import "./SettingModal.scss";
import html from "./SettingModal.html?raw";
import { elementFromHTML } from './Util';
import Engine from './Engine';
import { nullAs, bindAttributes } from "./Util";

export default class SettingModal {
  ge: Engine;
  el: HTMLElement;
  overlay = nullAs<HTMLElement>();
  gear = nullAs<HTMLElement>();
  exitLink = nullAs<HTMLAnchorElement>();

  nickname = nullAs<HTMLInputElement>();
  color = nullAs<HTMLInputElement>();
  playerSpeed = nullAs<HTMLInputElement>();
  playerSpeedLabel = nullAs<HTMLLabelElement>();
  shotSpeed = nullAs<HTMLInputElement>();
  shotSpeedLabel = nullAs<HTMLLabelElement>();
  autoFire = nullAs<HTMLInputElement>();
  autoFireInterval = nullAs<HTMLInputElement>();
  autoFireIntervalLabel = nullAs<HTMLLabelElement>();
  autoRecovery = nullAs<HTMLInputElement>();
  autoRecoveryInterval = nullAs<HTMLInputElement>();
  autoRecoveryIntervalLabel = nullAs<HTMLLabelElement>();

  _hidden: boolean = true;
  _inRoom: boolean = false;

  constructor(ge: Engine) {
    this.ge = ge;
    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);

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

    const playerSpeedValue = String(this.ge.setting.playerSpeed);
    this.playerSpeed.value = playerSpeedValue;
    this.playerSpeedLabel.innerText = this.playerSpeedLabelText(playerSpeedValue);

    const shotSpeedValue = String(this.ge.setting.shotSpeed);
    this.shotSpeed.value = shotSpeedValue;
    this.shotSpeedLabel.innerText = this.shotSpeedLabelText(shotSpeedValue);

    this.autoFire.checked = this.ge.setting.autoFire;

    const autoFireIntervalValue = String(this.ge.setting.autoFireInterval);
    this.autoFireInterval.value = autoFireIntervalValue;
    this.autoFireIntervalLabel.innerText = this.autoFireIntervalLabelText(autoFireIntervalValue);

    this.autoRecovery.checked = this.ge.setting.autoRecovery;

    const autoRecoveryIntervalValue = String(this.ge.setting.autoRecoveryInterval);
    this.autoRecoveryInterval.value = autoRecoveryIntervalValue;
    this.autoRecoveryIntervalLabel.innerText = this.autoRecoveryIntervalLabelText(autoRecoveryIntervalValue);
  }

  stopTouchPropagation(e: TouchEvent) {
    e.stopPropagation();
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
    this.ge.setting.autoFire = this.autoFire.checked;
  }

  onAutoFireIntervalInput(_: Event) {
    this.ge.setting.autoFireInterval = Number(this.autoFireInterval.value);
    this.autoFireIntervalLabel.innerText = this.autoFireIntervalLabelText(this.autoFireInterval.value);
  }

  autoFireIntervalLabelText(autoFireIntervalValue: string) {
    return "Auto fire interval: " + autoFireIntervalValue;
  }

  onAutoRecoveryChange(_: Event) {
    this.ge.setting.autoRecovery = this.autoRecovery.checked;
  }

  onAutoRecoveryIntervalInput(_: Event) {
    this.ge.setting.autoRecoveryInterval = Number(this.autoRecoveryInterval.value);
    this.autoRecoveryIntervalLabel.innerText = this.autoRecoveryIntervalLabelText(this.autoRecoveryInterval.value);
  }

  autoRecoveryIntervalLabelText(autoRecoveryIntervalValue: string) {
    return "Auto recovery interval: " + autoRecoveryIntervalValue;
  }

  onResetLinkClick(e: Event) {
    e.preventDefault();
    this.ge.setting.reset();
    this.loadSettings();
  }

  set hidden(hidden: boolean) {
    this._hidden = hidden;

    if (hidden) {
      this.overlay.classList.add("--hidden");
      this.gear.classList.remove("--active");

      if (this._inRoom) {
        this.ge.controller.ignoreKeyEvent = false;
      }
    } else {
      this.overlay.classList.remove("--hidden");
      this.gear.classList.add("--active");

      if (this._inRoom) {
        this.ge.controller.ignoreKeyEvent = true;
      }
    }
  }

  get hidden() {
    return this._hidden;
  }

  set inRoom(inRoom: boolean) {
    this._inRoom = inRoom;

    if (this._inRoom) {
      this.exitLink.classList.remove("--hidden");
    } else {
      this.exitLink.classList.add("--hidden");
    }
  }

  toggleSettingModal(e: Event) {
    e.preventDefault();
    this.hidden = !this.hidden;
  }
}
