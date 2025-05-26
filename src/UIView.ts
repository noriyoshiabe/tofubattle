import "./UIView.scss";
import html from './UIView.html?raw';
import { elementFromHTML } from './Util';
import gearImgUrl from './assets/gear.svg'
import Engine from './Engine';
import SettingModal from "./SettingModal";
import CameraControl from "./CameraControl";

export default class UIView {
  ge: Engine;
  el: HTMLElement;

  gear: HTMLElement;
  setting: SettingModal;
  cameraControl: CameraControl;

  constructor(ge: Engine) {
    this.ge = ge;
    this.el = elementFromHTML<HTMLElement>(html);

    this.gear = this.el.querySelector(".gear") as HTMLElement;
    this.gear.addEventListener("mousedown", this.toggleSettingModal.bind(this));
    this.gear.addEventListener("touchstart", this.toggleSettingModal.bind(this));

    const img = this.gear.querySelector("img") as HTMLImageElement;
    img.src = gearImgUrl;

    this.cameraControl = new CameraControl(ge, this);
    this.el.appendChild(this.cameraControl.el);

    this.setting = new SettingModal(ge, this);
    this.el.appendChild(this.setting.el);
  }

  toggleSettingModal(e: Event) {
    e.preventDefault();

    this.setting.shown = !this.setting.shown;
    if (this.setting.shown) {
      this.gear.classList.add("--active");
    } else {
      this.gear.classList.remove("--active");
    }
  }

  set showCameraControl(show: boolean) {
    this.cameraControl.shown = show;
  }
}
