import html from "./TopView.html?raw";
import { elementFromHTML, nullAs, bindAttributes } from "./Util";

export default class TopView {
  el: HTMLElement;
  roomLink = nullAs<HTMLAnchorElement>();

  constructor() {
    this.el = elementFromHTML<HTMLElement>(html);
    bindAttributes(this, this.el);

    this.roomLink.href = "/room#abechan-test"
  }
}
