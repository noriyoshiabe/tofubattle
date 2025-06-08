import "./UIView.scss";
import html from './UIView.html?raw';
import { elementFromHTML } from './Util';
import Engine from './Engine';
import SettingModal from "./SettingModal";
import { nullAs, bindAttributes } from "./Util";

export default class UIView {
  ge: Engine;
  el: HTMLElement;

  roomId = nullAs<HTMLElement>();
  gear = nullAs<HTMLElement>();
  setting: SettingModal;

  constructor(ge: Engine) {
    this.ge = ge;
    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);

    this.roomId.innerText = location.hash;

    this.onHashChange = this.onHashChange.bind(this);
    window.addEventListener("hashchange", this.onHashChange);

    this.setting = new SettingModal(ge, this);
    this.el.appendChild(this.setting.el);

    this.el.appendChild(ge.controller.padL.el);
    this.el.appendChild(ge.controller.padR.el);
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

  destroy() {
    window.removeEventListener("hashchange", this.onHashChange);
  }
}
