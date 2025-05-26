import "./CameraControl.scss";
import html from "./CameraControl.html?raw";
import { elementFromHTML } from './Util';
import rotateImgUrl from './assets/rotate.svg'
import pinImgUrl from './assets/pin.svg'
import Engine from './Engine';
import UIView from './UIView';

export default class CameraControl {
  ge: Engine;
  uiView: UIView;
  el: HTMLElement;

  rotateL: HTMLElement;
  rotateR: HTMLElement;
  pin: HTMLElement;

  _shown: boolean = false;

  constructor(ge: Engine, uiView: UIView) {
    this.ge = ge;
    this.uiView = uiView;
    this.el = elementFromHTML<HTMLElement>(html);

    this.rotateL = this.el.querySelector(".rotateL") as HTMLElement;
    this.rotateL.addEventListener("mousedown", this.rotateLStart.bind(this));
    this.rotateL.addEventListener("touchstart", this.rotateLStart.bind(this));
    this.rotateL.addEventListener("mouseup", this.rotateLEnd.bind(this));
    this.rotateL.addEventListener("touchend", this.rotateLEnd.bind(this));

    this.rotateR = this.el.querySelector(".rotateR") as HTMLElement;
    this.rotateR.addEventListener("mousedown", this.rotateRStart.bind(this));
    this.rotateR.addEventListener("touchstart", this.rotateRStart.bind(this));
    this.rotateR.addEventListener("mouseup", this.rotateREnd.bind(this));
    this.rotateR.addEventListener("touchend", this.rotateREnd.bind(this));

    this.pin = this.el.querySelector(".pin") as HTMLElement;
    this.pin.addEventListener("mousedown", this.toggleFixAngle.bind(this));
    this.pin.addEventListener("touchstart", this.toggleFixAngle.bind(this));

    let img;
    img = this.rotateL.querySelector("img") as HTMLImageElement;
    img.src = rotateImgUrl;
    img = this.rotateR.querySelector("img") as HTMLImageElement;
    img.src = rotateImgUrl;
    img = this.pin.querySelector("img") as HTMLImageElement;
    img.src = pinImgUrl;
  }

  rotateLStart(e: Event) {
    e.preventDefault();
    this.ge.camera.targetRotation += 30;
    this.rotateL.classList.add("--active");
  }

  rotateLEnd(e: Event) {
    e.preventDefault();
    this.rotateL.classList.remove("--active");
  }

  rotateRStart(e: Event) {
    e.preventDefault();
    this.ge.camera.targetRotation -= 30;
    this.rotateR.classList.add("--active");
  }

  rotateREnd(e: Event) {
    e.preventDefault();
    this.rotateR.classList.remove("--active");
  }

  toggleFixAngle(e: Event) {
    e.preventDefault();
    this.ge.camera.fixAngle = !this.ge.camera.fixAngle;

    if (this.ge.camera.fixAngle) {
      this.pin.classList.add("--active");
    } else {
      this.pin.classList.remove("--active");
    }
  }

  set shown(shown: boolean) {
    this._shown = shown;

    if (shown) {
      this.el.classList.remove("--hidden");
    } else {
      this.el.classList.add("--hidden");
    }
  }

  get shown() {
    return this._shown;
  }
}
