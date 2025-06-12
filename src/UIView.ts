import "./UIView.scss";
import html from './UIView.html?raw';
import { elementFromHTML } from './Util';
import Engine from './Engine';
import { nullAs, bindAttributes } from "./Util";

export default class UIView {
  ge: Engine;
  el: HTMLElement;

  roomId = nullAs<HTMLElement>();

  constructor(ge: Engine) {
    this.ge = ge;
    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);

    this.onHashChange = this.onHashChange.bind(this);
    window.addEventListener("hashchange", this.onHashChange);

    this.el.appendChild(ge.controller.padL.el);
    this.el.appendChild(ge.controller.padR.el);

    this.reset();
  }

  reset() {
    this.roomId.innerText = location.hash;
  }

  onHashChange(_: Event) {
    this.roomId.innerText = location.hash;
  }

  destroy() {
    window.removeEventListener("hashchange", this.onHashChange);
  }
}
