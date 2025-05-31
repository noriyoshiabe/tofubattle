import "./Pad.scss";
import html from "./Pad.html?raw";
import { Vector2 } from "./Matrix";
import { elementFromHTML } from './Util';
import Engine from './Engine';

type PadOption = {
  location: "left" | "right";
  normalize?: boolean;
};

export default class Pad {
  el: HTMLElement;
  outer: HTMLElement;
  inner: HTMLElement;
  v: Vector2 = new Vector2();
  _translate: string = "translate(0, 0)";
  _normalize: boolean;
  seq: number = 0;

  constructor({location, normalize}: PadOption) {
    this.el = elementFromHTML<HTMLElement>(html);
    this.el.classList.add(`--${location}`)
    this.outer = this.el.querySelector("span") as HTMLElement;
    this.inner = this.outer.querySelector("span") as HTMLElement;

    this.el.addEventListener("touchstart", this.onTouchStart.bind(this) as EventListener);
    this.el.addEventListener("touchend", this.onTouchEnd.bind(this) as EventListener);
    this.el.addEventListener("touchmove", this.onTouchMove.bind(this) as EventListener);

    this._normalize = normalize ?? false;
  }

  onTouchStart(e: TouchEvent) {
    e.preventDefault();
    const rect = this.outer.getBoundingClientRect();
    const point = this.touchToPoinInRect(e.targetTouches[0], rect);
    this._translate = `translate(${point.x}px, ${point.y}px)`;
    this.v = point.clone().scale(1 / (rect.width / 2));
    this.seq++;
  }

  onTouchMove(e: TouchEvent) {
    e.preventDefault();
    const rect = this.outer.getBoundingClientRect();
    const point = this.touchToPoinInRect(e.targetTouches[0], rect);
    this._translate = `translate(${point.x}px, ${point.y}px)`;
    this.v = point.clone().scale(1 / (rect.width / 2));
  }

  onTouchEnd(e: TouchEvent) {
    e.preventDefault();
    this._translate = `translate(0, 0)`;
    this.v = new Vector2();
    this.seq = 0;
  }

  touchToPoinInRect(t: Touch, rect: DOMRect) {
    const max = rect.width / 2;
    const x = t.clientX - rect.left - max;
    const y = t.clientY - rect.top - max;
    let v = new Vector2(x, y);
    if (!this._normalize && max > v.magnitude()) {
      return v;
    } else {
      return v.normalize().scale(max);
    }
  }

  update(_: Engine, hidden: boolean) {
    this.inner.style.transform = this._translate;
    if (hidden) {
      this.el.classList.add("--hidden");
    } else {
      this.el.classList.remove("--hidden");
    }
  }
}
