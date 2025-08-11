import "./Toast.scss";
import html from "./Toast.html?raw";
import type { NotificationObserver, Message } from "./Notification";
import { MessageTypes } from "./Notification";
import type { Context } from "./Context";
import { elementFromHTML, bindAttributes, nullAs, suppressMagnifierPopup } from "./Util";
import I18n, { I18nTranslation } from "./I18n";
import type { Lang, I18nObserver } from "./I18n";

export default class Toast implements NotificationObserver, I18nObserver {
  el: HTMLElement;
  content = nullAs<HTMLElement>();
  hiddenTimer: number = 0;
  lastMessage: Message | null = null;

  constructor(ctx: Context) {
    this.el = elementFromHTML<HTMLElement>(html);
    bindAttributes(this, this.el);
    suppressMagnifierPopup(this.el);

    this.el.addEventListener("click", this.handleAnchorClick.bind(this));

    ctx.notification.addObserver(this);
    I18n.addObserver(this);
  }

  onMessage(message: Message) {
    this.content.innerHTML = message.content.toString();
    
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

    this.lastMessage = message;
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

  onChangeLang(_: Lang) {
    if (this.lastMessage && this.lastMessage.content instanceof I18nTranslation) {
      this.content.innerHTML = this.lastMessage.content.toString();
    }
  }
}
