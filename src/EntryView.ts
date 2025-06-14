import "./EntryView.scss";
import html from "./EntryView.html?raw";
import { elementFromHTML, nullAs, bindAttributes } from './Util';

export type State = "connecting" | "ready" | "playing" | "killed";

export default class EntryView {
  el: HTMLElement;
  message = nullAs<HTMLElement>();
  start = nullAs<HTMLAnchorElement>();
  replay = nullAs<HTMLAnchorElement>();
  onClickStart: () => void = () => {};
  onClickReplay: () => void = () => {};

  constructor() {
    this.el = elementFromHTML<HTMLElement>(html);
    bindAttributes(this, this.el);
  }

  set state(state: State) {
    switch (state) {
    case "connecting":
      this.el.classList.remove("--hidden");
      this.start.classList.add("--hidden");
      this.replay.classList.add("--hidden");
      this.message.innerText = "Connectiong...";
      break;
    case "ready":
      this.el.classList.remove("--hidden");
      this.start.classList.remove("--hidden");
      this.replay.classList.add("--hidden");
      this.message.innerText = "Are you ready?";
      break;
    case "playing":
      this.el.classList.add("--hidden");
      break;
    case "killed":
      this.el.classList.remove("--hidden");
      this.start.classList.add("--hidden");
      this.replay.classList.remove("--hidden");
      this.message.innerText = "You are killed.";
      break;
    }
  }

  _onClickStart(e: Event) {
    e.preventDefault();
    this.onClickStart();
  }

  _onClickReplay(e: Event) {
    e.preventDefault();
    this.onClickReplay();
  }
}
