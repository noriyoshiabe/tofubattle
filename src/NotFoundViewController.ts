import "./NotFoundView.scss";
import html from "./NotFoundView.html?raw";
import type { ViewController } from "./ViewController";
import { elementFromHTML, bindAttributes } from "./Util";
import type { Context } from "./Context";

export default class NotFoundViewController implements ViewController {
  el: HTMLElement;

  constructor(_: Context) {
    this.el = elementFromHTML(html);
    bindAttributes(this, this.el);
  }
}
