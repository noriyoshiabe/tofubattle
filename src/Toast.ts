import "./Toast.scss";
import html from "./Toast.html?raw";
import type { NotificationObserver, Message } from "./Notification";
import { MessageTypes } from "./Notification";
import type { Context } from "./Context";
import { elementFromHTML, bindAttributes, nullAs, suppressMagnifierPopup } from "./Util";

export default class Toast implements NotificationObserver {
  el: HTMLElement;
  content = nullAs<HTMLElement>();
  hiddenTimer: number = 0;

  constructor(ctx: Context) {
    this.el = elementFromHTML<HTMLElement>(html);
    bindAttributes(this, this.el);
    suppressMagnifierPopup(this.el);

    this.el.addEventListener("click", this.handleAnchorClick.bind(this));

    ctx.notification.addObserver(this);
  }

  onMessage(message: Message) {
    this.content.innerHTML = message.content;
    
    this.el.classList.remove(...MessageTypes.map((t) => "--" + t));
    this.el.classList.add("--" + message.type);

    this.el.classList.remove("--active", "--fade");
    setTimeout(() => this.el.classList.add("--active", "--fade"));

    this.clearHiddenTimer();

    if (message.options.timeout) {
      this.hiddenTimer = setTimeout(() => {
        this.el.classList.remove("--active");
        this.hiddenTimer = 0;
      }, message.options.timeout);
    }
  }

  onClick(e: Event) {
    if (e.target instanceof HTMLAnchorElement) {
      return;
    }

    this.el.classList.remove("--active");
    this.clearHiddenTimer();
  }

  handleAnchorClick(e: Event) {
    if (e.target instanceof HTMLAnchorElement) {
      this.el.classList.remove("--active");
      this.clearHiddenTimer();
    }
  }

  clearHiddenTimer() {
    if (this.hiddenTimer) {
      clearTimeout(this.hiddenTimer);
      this.hiddenTimer = 0;
    }
  }
}
