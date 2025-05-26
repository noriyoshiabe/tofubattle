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
  cameraControl: HTMLInputElement;
  playerSpeed: HTMLInputElement;
  playerSpeedLabel: HTMLLabelElement;
  shotSpeed: HTMLInputElement;
  shotSpeedLabel: HTMLLabelElement;
  cameraSpeed: HTMLInputElement;
  cameraSpeedLabel: HTMLLabelElement;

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
    this.uiView.showCameraControl = cameraControlValue == "1";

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
    this.ge.camera.speed = Number(this.cameraSpeed.value);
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
