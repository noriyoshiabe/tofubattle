import "./SettingModal.scss";
import html from "./SettingModal.html?raw";
import { elementFromHTML } from './Util';
import Engine from './Engine';
import Player from "./Player";
import Shot from "./Shot";
import UIView from "./UIView";
import type { MoveMode, ShotMode } from "./Controller";

export default class SettingModal {
  ge: Engine;
  uiView: UIView;
  el: HTMLElement;

  name: HTMLInputElement;
  color: HTMLInputElement;
  cameraControl: HTMLInputElement;
  moveModeScreen: HTMLInputElement;
  moveModePad: HTMLInputElement;
  shotModeScreen: HTMLInputElement;
  shotModePad: HTMLInputElement;
  playerSpeed: HTMLInputElement;
  playerSpeedLabel: HTMLLabelElement;
  shotSpeed: HTMLInputElement;
  shotSpeedLabel: HTMLLabelElement;
  cameraSpeed: HTMLInputElement;
  cameraSpeedLabel: HTMLLabelElement;
  autoFire: HTMLInputElement;
  autoFireInterval: HTMLInputElement;
  autoFireIntervalLabel: HTMLLabelElement;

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

    const cameraControlValue = localStorage.getItem("camera-control");
    this.cameraControl = this.el.querySelector("#setting__cameraControl") as HTMLInputElement;
    this.cameraControl.checked = cameraControlValue == "1";
    this.cameraControl.addEventListener("change", this.onCameraControlChange.bind(this));

    const moveModeValue = localStorage.getItem("move-mode") || "screen";
    this.moveModeScreen = this.el.querySelector("#setting__moveMode_screen") as HTMLInputElement;
    this.moveModeScreen.checked = moveModeValue == "screen";
    this.moveModeScreen.addEventListener("change", this.onMoveModeChange.bind(this));
    this.moveModePad = this.el.querySelector("#setting__moveMode_pad") as HTMLInputElement;
    this.moveModePad.checked = moveModeValue == "pad";
    this.moveModePad.addEventListener("change", this.onMoveModeChange.bind(this));

    const shotModeValue = localStorage.getItem("shot-mode") || "screen";
    this.shotModeScreen = this.el.querySelector("#setting__shotMode_screen") as HTMLInputElement;
    this.shotModeScreen.checked = shotModeValue == "screen";
    this.shotModeScreen.addEventListener("change", this.onShotModeChange.bind(this));
    this.shotModePad = this.el.querySelector("#setting__shotMode_pad") as HTMLInputElement;
    this.shotModePad.checked = shotModeValue == "pad";
    this.shotModePad.addEventListener("change", this.onShotModeChange.bind(this));

    const playerSpeedValue = localStorage.getItem("player-speed") || "80";
    this.playerSpeedLabel = this.el.querySelector("label[for=setting__playerSpeed]") as HTMLLabelElement;
    this.playerSpeedLabel.innerText = this.playerSpeedLabelText(playerSpeedValue);
    this.playerSpeed = this.el.querySelector("#setting__playerSpeed") as HTMLInputElement;
    this.playerSpeed.value = playerSpeedValue;
    this.playerSpeed.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.playerSpeed.addEventListener("input", this.onPlayerSpeedInput.bind(this));

    const shotSpeedValue = localStorage.getItem("shot-speed") || "80";
    this.shotSpeedLabel = this.el.querySelector("label[for=setting__shotSpeed]") as HTMLLabelElement;
    this.shotSpeedLabel.innerText = this.shotSpeedLabelText(shotSpeedValue);
    this.shotSpeed = this.el.querySelector("#setting__shotSpeed") as HTMLInputElement;
    this.shotSpeed.value = shotSpeedValue;
    this.shotSpeed.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.shotSpeed.addEventListener("input", this.onShotSpeedInput.bind(this));

    const cameraSpeedValue = localStorage.getItem("camera-speed") || "80";
    this.cameraSpeedLabel = this.el.querySelector("label[for=setting__cameraSpeed]") as HTMLLabelElement;
    this.cameraSpeedLabel.innerText = this.cameraSpeedLabelText(cameraSpeedValue);
    this.cameraSpeed = this.el.querySelector("#setting__cameraSpeed") as HTMLInputElement;
    this.cameraSpeed.value = cameraSpeedValue;
    this.cameraSpeed.addEventListener("touchmove", (e: TouchEvent) => e.stopPropagation());
    this.cameraSpeed.addEventListener("input", this.onCameraSpeedInput.bind(this));

    const autoFireValue = localStorage.getItem("auto-fire");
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

    // Need refactoring.
    setTimeout(() => {
      this.uiView.showCameraControl = cameraControlValue == "1";
      this.ge.camera.speed = Number(this.cameraSpeed.value);
      this.ge.controller.moveMode = moveModeValue as MoveMode;
      this.ge.controller.shotMode = shotModeValue as ShotMode;
      this.ge.controller.autoFire = autoFireValue == "1";
      this.ge.controller.autoFireInterval = Number(autoFireIntervalValue);
    });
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

  onCameraControlChange(_: Event) {
    const value = this.cameraControl.checked ? "1" : "0";
    localStorage.setItem("camera-control", value);
    this.uiView.showCameraControl = value == "1";
  }

  onMoveModeChange(_: Event) {
    const value = this.moveModeScreen.checked ? "screen" : "pad";
    localStorage.setItem("move-mode", value);
    this.ge.controller.moveMode = value;
  }

  onShotModeChange(_: Event) {
    const value = this.shotModeScreen.checked ? "screen" : "pad";
    localStorage.setItem("shot-mode", value);
    this.ge.controller.shotMode = value;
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

  cameraSpeedLabelText(cameraSpeedValue: string) {
    return "Camera speed: " + cameraSpeedValue;
  }

  onCameraSpeedInput(_: Event) {
    this.ge.camera.speed = Number(this.cameraSpeed.value);
    localStorage.setItem("camera-speed", this.cameraSpeed.value);
    this.cameraSpeedLabel.innerText = this.cameraSpeedLabelText(this.cameraSpeed.value);
  }

  onAutoFireChange(_: Event) {
    const value = this.autoFire.checked ? "1" : "0";
    localStorage.setItem("auto-fire", value);
    this.ge.controller.autoFire = value == "1";
  }

  autoFireIntervalLabelText(autoFireIntervalValue: string) {
    return "Auto fire interval: " + autoFireIntervalValue;
  }

  onAutoFireIntervalInput(_: Event) {
    this.ge.controller.autoFireInterval = Number(this.autoFireInterval.value);
    localStorage.setItem("auto-fire-interval", this.autoFireInterval.value);
    this.autoFireIntervalLabel.innerText = this.autoFireIntervalLabelText(this.autoFireInterval.value);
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
