import "./Pad.scss";
import html from "./Pad.html?raw";
import { Vector2 } from "./Matrix";
import { elementFromHTML, isPC } from './Util';
import Engine from './Engine';

type PadOption = {
  location: "left" | "right";
  normalize?: boolean;
};

export default class Pad {
  el: HTMLElement;
  outer: HTMLElement;
  inner: HTMLElement;
  _translate: string = "translate(0, 0)";
  _normalize: boolean;
  seq: number = 0;
  center: Vector2 = new Vector2();
  point: Vector2 = new Vector2();
  velocity: number = 0;
  inTouch: boolean = false;
  hidden: boolean = isPC();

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
    this.seq++;
    this.center = new Vector2(rect.left + rect.width / 2, rect.top + rect.height / 2);
    this.point = new Vector2(point.x + this.center.x, point.y + this.center.y);
    this.velocity = point.magnitude() / (rect.width / 2);
    this.inTouch = true;
  }

  onTouchMove(e: TouchEvent) {
    e.preventDefault();
    const rect = this.outer.getBoundingClientRect();
    const point = this.touchToPoinInRect(e.targetTouches[0], rect);
    this._translate = `translate(${point.x}px, ${point.y}px)`;
    this.point = new Vector2(point.x + this.center.x, point.y + this.center.y);
    this.velocity = point.magnitude() / (rect.width / 2);
  }

  onTouchEnd(e: TouchEvent) {
    e.preventDefault();
    this._translate = `translate(0, 0)`;
    this.point = new Vector2();
    this.velocity = 0;
    this.inTouch = false;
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

  update(_: Engine) {
    this.inner.style.transform = this._translate;

    if (this.hidden) {
      this.el.classList.add("--hidden");
    } else {
      this.el.classList.remove("--hidden");
    }
  }
}
