import "./Toast.scss";
import html from "./Toast.html?raw";
import type { NotificationObserver, Message } from "./Notification";
import { MessageTypes } from "./Notification";
import type { Context } from "./Context";
import { elementFromHTML, bindAttributes, nullAs, suppressMagnifierPopup } from "./Util";

export default class Toast implements NotificationObserver {
  el: HTMLElement;
  text = nullAs<HTMLElement>();
  hiddenTimer: number = 0;

  constructor(ctx: Context) {
    this.el = elementFromHTML<HTMLElement>(html);
    bindAttributes(this, this.el);
    suppressMagnifierPopup(this.el);

    ctx.notification.addObserver(this);
  }

  onMessage(message: Message) {
    while (this.text.lastChild) {
      this.text.removeChild(this.text.lastChild);
    }

    message.text.split("\n").map((t) => document.createTextNode(t)).
      flatMap((n) => [n, document.createElement("br")]).slice(0, -1).
      forEach((e) => this.text.appendChild(e));
    
    this.el.classList.remove(...MessageTypes.map((t) => "--" + t));
    this.el.classList.add("--" + message.type);

    this.el.classList.remove("--active", "--fade");
    setTimeout(() => this.el.classList.add("--active", "--fade"));

    this.hiddenTimer = setTimeout(() => {
      this.el.classList.remove("--active");
      this.hiddenTimer = 0;
    }, 5000);
  }

  onClick(_: Event) {
    this.el.classList.remove("--active");

    if (this.hiddenTimer) {
      clearTimeout(this.hiddenTimer);
      this.hiddenTimer = 0;
    }
  }
}
