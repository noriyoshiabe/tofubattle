import "./STUNModal.scss";
import html from "./STUNModal.html?raw";
import { elementFromHTML, bindAttributes, nullAs } from "./Util";
import applyModalMixin from "./ModalMixin";
import I18n from "./I18n";

export default class STUNModal {
  el: HTMLElement;
  message = nullAs<HTMLElement>();
  link = nullAs<HTMLAnchorElement>();

  constructor() {
    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);
    applyModalMixin(this);
  }

  show() {
    this.message.innerText = I18n.t("CANNOT_CONNECT_TO_STUN");
    this.link.innerText = I18n.t("WHAT_IS_THIS");

    this.el.classList.remove("--hidden");
  }

  close() {
    this.el.classList.add("--hidden");
  }

  onClickLink(_: Event) {
    this.el.classList.add("--hidden");
  }
}
