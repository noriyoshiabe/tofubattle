import "./SessionView.scss";
import html from "./SessionView.html?raw";
import { elementFromHTML, nullAs, bindAttributes, isPC } from "./Util";
import Tofu from "./Tofu";

export type State = "connecting" | "matched" | "ready" | "playing" | "killed";

export default class SessionView {
  el: HTMLElement;
  overlay = nullAs<HTMLElement>();
  message = nullAs<HTMLElement>();
  start = nullAs<HTMLAnchorElement>();
  replay = nullAs<HTMLAnchorElement>();
  controls = nullAs<HTMLElement>();
  waitingRemoteUser = nullAs<HTMLElement>();
  okCancel = nullAs<HTMLElement>();
  exitSession = nullAs<HTMLElement>();
  fullscreen = nullAs<HTMLElement>();
  onClickStart: () => void = () => {};
  onClickReplay: () => void = () => {};
  onExit: () => void = () => {};
  killer: Tofu | null = null;
  _state: State = "connecting";
  _waiting: boolean = false;
  _exit: boolean = false;

  constructor() {
    this.el = elementFromHTML<HTMLElement>(html);
    bindAttributes(this, this.el);
    this.waitingRemoteUser.classList.add("--hidden");

    if (!document.documentElement.requestFullscreen) {
      this.fullscreen.classList.add("--hidden");
    }
  }

  updateView() {
    const showControls = isPC() && !this._exit && this._state == "ready";
    this.controls.classList.toggle("--hidden", !showControls);

    if (this._exit) {
      this.overlay.classList.remove("--hidden");
      this.start.classList.add("--hidden");
      this.replay.classList.add("--hidden");
      this.okCancel.classList.remove("--hidden");
      this.message.innerText = "Exit the session?";
      this.exitSession.classList.add("--active");
    } else {
      this.okCancel.classList.add("--hidden");
      this.exitSession.classList.remove("--active");

      switch (this._state) {
      case "connecting":
        this.overlay.classList.remove("--hidden");
        this.start.classList.add("--hidden");
        this.replay.classList.add("--hidden");
        this.message.innerText = "Connectiong...";
        break;
      case "matched":
        this.overlay.classList.remove("--hidden");
        this.start.classList.add("--hidden");
        this.replay.classList.add("--hidden");
        this.message.innerText = "Matched for a session.";
        break;
      case "ready":
        this.overlay.classList.remove("--hidden");
        this.start.classList.remove("--hidden");
        this.replay.classList.add("--hidden");
        this.message.innerText = "Are you ready?";
        break;
      case "playing":
        this.overlay.classList.add("--hidden");
        break;
      case "killed":
        this.overlay.classList.remove("--hidden");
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
    }

    if (this._waiting) {
      this.waitingRemoteUser.classList.remove("--hidden");
    } else {
      this.waitingRemoteUser.classList.add("--hidden");
    }
  }

  set state(state: State) {
    this._state = state;
    this.updateView();
  }

  get state() {
    return this._state;
  }

  set waiting(waiting: boolean) {
    this._waiting = waiting;
    this.updateView();
  } 

  set exit(exit: boolean) {
    this._exit = exit;
    this.updateView();
  }

  get exit() {
    return this._exit;
  }

  set hidden(hidden: boolean) {
    if (hidden) {
      this.el.classList.add("--hidden");
    } else {
      this.el.classList.remove("--hidden");
    }
  }

  get hidden() {
    return this.el.classList.contains("--hidden");
  }

  _onClickStart(_: Event) {
    this.onClickStart();
  }

  _onClickReplay(_: Event) {
    this.onClickReplay();
  }

  _onClickOk(_: Event) {
    if (this._exit) {
      this.onExit();
      this.exit = false;
    }
  }

  _onClickCancel(_: Event) {
    this.exit = false;
  }

  _onClickExit(e: Event) {
    if ("ontouchstart" in window && e.type == "mousedown") {
      // Prevent double event handling with toggle button for Android Chrome browser.
      return;
    }

    this.exit = !this._exit;
  }

  _onClickFullScreen(_e: Event) {
    document.documentElement.requestFullscreen();
  }
}
