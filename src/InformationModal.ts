import "./InformationModal.scss";
import html from "./InformationModal.html?raw";
import { elementFromHTML, bindAttributes } from "./Util";
import applyModalMixin from "./ModalMixin";

export default class InformationModal {
  el: HTMLElement;

  constructor() {
    this.el = elementFromHTML<HTMLElement>(html);

    bindAttributes(this, this.el);
    applyModalMixin(this);
  }

  show() {
    this.el.classList.remove("--hidden");
  }

  close() {
    this.el.classList.add("--hidden");
  }

  onClickClose(_: Event) {
    this.el.classList.add("--hidden");
  }
}
