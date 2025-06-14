import "./EntryView.scss";
import html from "./EntryView.html?raw";
import { elementFromHTML, nullAs, bindAttributes } from './Util';
import Tofu from './Tofu';

export type State = "connecting" | "ready" | "playing" | "killed";

export default class EntryView {
  el: HTMLElement;
  message = nullAs<HTMLElement>();
  start = nullAs<HTMLAnchorElement>();
  replay = nullAs<HTMLAnchorElement>();
  onClickStart: () => void = () => {};
  onClickReplay: () => void = () => {};
  killer: Tofu | null = null;
  _state: State = "connecting";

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
      if (this.killer) {
        this.message.innerText = this.killer.info.nickname + " killed you.";
      } else {
        this.message.innerText = "Someone killed you.";
      }
      break;
    }

    this._state = state;
  }

  get state() {
    return this._state;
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
