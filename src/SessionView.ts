import "./SessionView.scss";
import html from "./SessionView.html?raw";
import { elementFromHTML, nullAs, bindAttributes } from "./Util";
import Tofu from "./Tofu";

export type State = "connecting" | "ready" | "playing" | "killed";

export default class SessionView {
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
        this.replay.innerText = "Revenge";
      } else {
        this.message.innerText = "You are died.";
        this.replay.innerText = "Respawn";
      }
      break;
    }

    this._state = state;
  }

  get state() {
    return this._state;
  }

  _onClickStart(_: Event) {
    this.onClickStart();
  }

  _onClickReplay(_: Event) {
    this.onClickReplay();
  }
}
