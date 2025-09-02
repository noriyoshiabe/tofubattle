import "./NotFoundView.scss";
import html from "./NotFoundView.html?raw";
import type { ViewController } from "./ViewController";
import { elementFromHTML, bindAttributes } from "./Util";
import type { Context } from "./Context";
import Router from "./Router";

export default class NotFoundViewController implements ViewController {
  el: HTMLElement;

  constructor(_router: Router, _ctx: Context) {
    this.el = elementFromHTML(html);
    bindAttributes(this, this.el);
  }

  get title() {
    return "Not Found";
  }
}
