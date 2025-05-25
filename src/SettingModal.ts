import "./SettingModal.css";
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
  shotSpeed: HTMLInputElement;
  cameraSpeed: HTMLInputElement;
  _player: Player | null = null;
  _shot: Shot | null = null;
  _shown: boolean = false;

  constructor(ge: Engine, uiView: UIView) {
    this.ge = ge;
    this.uiView = uiView;

    this.el = document.createElement("div");
    this.el.id = "setting";
    this.el.addEventListener("touchmove", (e: TouchEvent) => e.preventDefault());
    this.el.classList.add("hidden");

    const nameLabel = document.createElement("label");
    nameLabel.htmlFor = "name";
    nameLabel.innerText = "Nickname:";
    this.el.appendChild(nameLabel);

    this.name = document.createElement("input");
    this.name.id = "name";
    this.name.type = "text";
    this.name.value = localStorage.getItem("name") || "noname";
    this.name.addEventListener("change", (_) => {
      const n = this.name.value || "noname";
      this._player!.name.text = n;
      this._player!.notifyProfileChange();
      localStorage.setItem("name", n);
      this.name.blur();
    });
    this.name.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        const n = this.name.value || "noname";
        this._player!.name.text = n;
        this._player!.notifyProfileChange();
        localStorage.setItem("name", n);
        this.name.blur();
      }
    });

    this.el.appendChild(this.name);

    const colorLabel = document.createElement("label");
    colorLabel.htmlFor = "color";
    colorLabel.innerText = "Color:";
    this.el.appendChild(colorLabel);

    const colorValue = localStorage.getItem("color") || "0";
    this.color = document.createElement("input");
    this.color.id = "color";
    this.color.type = "range";
    this.color.min = "0";
    this.color.max = "360";
    this.color.step = "5";
    this.color.style.backgroundColor = this.backgroundColorForColor(colorValue);
    this.color.style.filter = this.filterForColor(colorValue);
    this.color.value = colorValue;
    this.color.addEventListener("touchmove", (e: TouchEvent) => {
      e.stopPropagation();
    });
    this.color.addEventListener("input", (_) => {
      this._player!.hue = Number(this.color.value);
      this._player!.notifyProfileChange();
      this.color.style.backgroundColor = this.backgroundColorForColor(this.color.value);
      this.color.style.filter = this.filterForColor(this.color.value);
      localStorage.setItem("color", this.color.value);
    });

    this.el.appendChild(this.color);

    const cameraControlLabel = document.createElement("label");
    cameraControlLabel.htmlFor = "camera-control";
    cameraControlLabel.innerText = "Camera control:";
    this.el.appendChild(cameraControlLabel);

    const cameraControlValue = localStorage.getItem("camera-control");
    this.cameraControl = document.createElement("input");
    this.cameraControl.id = "camera-control";
    this.cameraControl.type = "checkbox";
    this.cameraControl.checked = cameraControlValue == "1";
    this.cameraControl.addEventListener("change", (_) => {
      const value = this.cameraControl.checked ? "1" : "0";
      localStorage.setItem("camera-control", value);
      this.uiView.showCameraControl = value == "1";
    });
    this.uiView.showCameraControl = cameraControlValue == "1";

    this.el.appendChild(this.cameraControl);

    const playerSpeedValue = localStorage.getItem("player-speed") || "80";
    const playerSpeedLabel = document.createElement("label");
    playerSpeedLabel.htmlFor = "player-speed";
    playerSpeedLabel.innerText = "Player speed: " + playerSpeedValue;
    this.el.appendChild(playerSpeedLabel);

    this.playerSpeed = document.createElement("input");
    this.playerSpeed.id = "player-speed";
    this.playerSpeed.type = "range";
    this.playerSpeed.min = "10";
    this.playerSpeed.max = "100";
    this.playerSpeed.step = "5";
    this.playerSpeed.value = playerSpeedValue;
    this.playerSpeed.addEventListener("touchmove", (e: TouchEvent) => {
      e.stopPropagation();
    });
    this.playerSpeed.addEventListener("input", (_) => {
      this._player!.speed = Number(this.playerSpeed.value);
      localStorage.setItem("player-speed", this.playerSpeed.value);
      playerSpeedLabel.innerText = "Player speed: " + this.playerSpeed.value;
    });

    this.el.appendChild(this.playerSpeed);

    const shotSpeedValue = localStorage.getItem("shot-speed") || "80";
    const shotSpeedLabel = document.createElement("label");
    shotSpeedLabel.htmlFor = "shot-speed";
    shotSpeedLabel.innerText = "Shot speed: " + shotSpeedValue;
    this.el.appendChild(shotSpeedLabel);

    this.shotSpeed = document.createElement("input");
    this.shotSpeed.id = "shot-speed";
    this.shotSpeed.type = "range";
    this.shotSpeed.min = "10";
    this.shotSpeed.max = "100";
    this.shotSpeed.step = "5";
    this.shotSpeed.value = shotSpeedValue;
    this.shotSpeed.addEventListener("touchmove", (e: TouchEvent) => {
      e.stopPropagation();
    });
    this.shotSpeed.addEventListener("input", (_) => {
      this._shot!.speed = Number(this.shotSpeed.value);
      localStorage.setItem("shot-speed", this.shotSpeed.value);
      shotSpeedLabel.innerText = "Shot speed: " + this.shotSpeed.value;
    });

    this.el.appendChild(this.shotSpeed);

    const cameraSpeedValue = localStorage.getItem("camera-speed") || "80";
    const cameraSpeedLabel = document.createElement("label");
    cameraSpeedLabel.htmlFor = "camera-speed";
    cameraSpeedLabel.innerText = "Camera speed: " + cameraSpeedValue;
    this.el.appendChild(cameraSpeedLabel);

    this.cameraSpeed = document.createElement("input");
    this.cameraSpeed.id = "camera-speed";
    this.cameraSpeed.type = "range";
    this.cameraSpeed.min = "10";
    this.cameraSpeed.max = "100";
    this.cameraSpeed.step = "5";
    this.cameraSpeed.value = cameraSpeedValue;
    this.cameraSpeed.addEventListener("touchmove", (e: TouchEvent) => {
      e.stopPropagation();
    });
    this.cameraSpeed.addEventListener("input", (_) => {
      this.ge.camera.speed = Number(this.cameraSpeed.value);
      localStorage.setItem("camera-speed", this.cameraSpeed.value);
      cameraSpeedLabel.innerText = "Camera speed: " + this.cameraSpeed.value;
    });

    this.el.appendChild(this.cameraSpeed);
  }

  set shown(shown: boolean) {
    this._shown = shown;

    if (shown) {
      this.el.classList.remove("hidden");
      this.ge.controller.ignoreKeyEvent = true;
    } else {
      this.el.classList.add("hidden");
      this.ge.controller.ignoreKeyEvent = false;
    }
  }

  get shown() {
    return this._shown;
  }

  set player(player: Player) {
    this._player = player;
    player.name.text = this.name.value || "noname";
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
