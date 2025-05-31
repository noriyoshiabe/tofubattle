import "./UIView.scss";
import html from './UIView.html?raw';
import { elementFromHTML } from './Util';
import Engine from './Engine';
import SettingModal from "./SettingModal";
import CameraControl from "./CameraControl";

export default class UIView {
  ge: Engine;
  el: HTMLElement;

  roomId: HTMLElement;
  gear: HTMLElement;
  setting: SettingModal;
  cameraControl: CameraControl;

  constructor(ge: Engine) {
    this.ge = ge;
    this.el = elementFromHTML<HTMLElement>(html);

    this.gear = this.el.querySelector(".gear") as HTMLElement;
    this.gear.addEventListener("mousedown", this.toggleSettingModal.bind(this));
    this.gear.addEventListener("touchstart", this.toggleSettingModal.bind(this));

    this.roomId = this.el.querySelector(".roomId") as HTMLElement;
    this.roomId.innerText = location.hash;
    window.addEventListener("hashchange", this.onHashChange.bind(this));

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

  onHashChange(_: Event) {
    this.roomId.innerText = location.hash;
  }

  set showCameraControl(show: boolean) {
    this.cameraControl.shown = show;
  }
}
