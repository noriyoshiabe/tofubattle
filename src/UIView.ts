import "./UIView.css";
import gearImgUrl from './assets/gear.svg'
import pinImgUrl from './assets/pin.svg'
import rotateImgUrl from './assets/rotate.svg'
import Engine from './Engine';
import Player from "./Player";
import SettingModal from "./SettingModal";

export default class UIView {
  ge: Engine;
  el: HTMLElement;

  gear: HTMLElement;
  pin: HTMLElement;
  rotateL: HTMLElement;
  rotateR: HTMLElement;
  setting: SettingModal;

  constructor(ge: Engine) {
    this.ge = ge;

    this.el = document.createElement("div");
    this.el.id = "ui-view";

    const toggleSettingModal = (e: Event) => {
      e.preventDefault();

      this.setting.shown = !this.setting.shown;
      if (this.setting.shown) {
        gear.classList.add("active");
      } else {
        gear.classList.remove("active");
      }
    };

    const gear = this.createButton(gearImgUrl);
    gear.id = "gear";
    gear.onmousedown = toggleSettingModal;
    gear.ontouchstart = toggleSettingModal;
    this.el.appendChild(gear);
    this.gear = gear;

    const toggleFixAngle = (e: Event) => {
      e.preventDefault();
      this.ge.camera.fixAngle = !this.ge.camera.fixAngle;

      if (this.ge.camera.fixAngle) {
        pin.classList.add("active");
      } else {
        pin.classList.remove("active");
      }
    };

    const pin = this.createButton(pinImgUrl);
    pin.id = "pin";
    pin.onmousedown = toggleFixAngle;
    pin.ontouchstart = toggleFixAngle;
    this.el.appendChild(pin);
    this.pin = pin;

    const rotate = (e: Event) => {
      e.preventDefault();
      const el = e.target as HTMLElement;
      switch (el.id) {
      case "rotateL":
        this.ge.camera.targetRotation += 30;
        break;
      case "rotateR":
        this.ge.camera.targetRotation -= 30;
        break;
      }
      el.classList.add("active");
    };

    const rotateEnd = (e: Event) => {
      e.preventDefault();
      (e.target as HTMLElement).classList.remove("active");
    };

    const rotateL = this.createButton(rotateImgUrl);
    rotateL.id = "rotateL";
    rotateL.onmousedown = rotate;
    rotateL.ontouchstart = rotate;
    rotateL.onmouseup = rotateEnd;
    rotateL.ontouchend = rotateEnd;

    this.el.appendChild(rotateL);
    this.rotateL = rotateL;

    const rotateR = this.createButton(rotateImgUrl);
    rotateR.id = "rotateR";
    rotateR.onmousedown = rotate;
    rotateR.ontouchstart = rotate;
    rotateR.onmouseup = rotateEnd;
    rotateR.ontouchend = rotateEnd;

    this.el.appendChild(rotateR);
    this.rotateR = rotateR;

    this.showCameraControl = false;

    this.setting = new SettingModal(ge, this);
    this.el.appendChild(this.setting.el);
  }

  set showCameraControl(show: boolean) {
    if (show) {
      this.pin.classList.remove("hidden");
      this.rotateL.classList.remove("hidden");
      this.rotateR.classList.remove("hidden");
    } else {
      this.pin.classList.add("hidden");
      this.rotateL.classList.add("hidden");
      this.rotateR.classList.add("hidden");
    }
  }

  set player(player: Player) {
    this.setting.player = player;
  }

  createButton(imgUrl: string) {
    const container = document.createElement("div");
    const img = document.createElement("img");
    img.src = imgUrl;
    container.appendChild(img)
    return container;
  }
}
