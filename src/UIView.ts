import "./UIView.css";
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

    this.cameraControl = new CameraControl(ge, this);
    this.el.appendChild(this.cameraControl.el);

    this.setting = new SettingModal(ge, this);
    this.el.appendChild(this.setting.el);
  }

  set showCameraControl(show: boolean) {
    this.cameraControl.shown = show;
  }

  // TODO move to HTML
  createButton(imgUrl: string) {
    const container = document.createElement("div");
    const img = document.createElement("img");
    img.src = imgUrl;
    container.appendChild(img)
    return container;
  }
}
