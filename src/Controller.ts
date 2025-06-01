import { Vector3, Vector2 } from "./Matrix";
import Engine from './Engine';
import Pad from './Pad';

export default class Controller {
  ge: Engine;
  keys: Record<string, number | undefined> = {};
  keySequence: Record<string, number | undefined> = {};
  mousePoint: Vector2 = new Vector2();
  ignoreKeyEvent: boolean = false;
  padL: Pad;
  padR: Pad;
  autoFire: boolean = false;
  autoFireElapsed: number = 0;
  autoFireInterval: number = 125;

  constructor(ge: Engine) {
    this.ge = ge;

    window.addEventListener("keydown", this.onKeyDown.bind(this));
    window.addEventListener("keyup", this.onKeyUp.bind(this));
    this.ge.gl.canvas.addEventListener("mousemove", this.onMouseMove.bind(this) as EventListener);

    this.padL = new Pad({location: "left"});
    this.ge.uiView.el.appendChild(this.padL.el);
    this.padR = new Pad({location: "right", normalize: true});
    this.ge.uiView.el.appendChild(this.padR.el);
  }

  onKeyDown(e: KeyboardEvent) {
    if (this.ignoreKeyEvent) {
      return;
    }
    e.preventDefault();

    if (this.keys[e.code]) {
      return;
    }

    this.keySequence[e.code] = (this.keySequence[e.code] ?? 0) + 1;
    this.keys[e.code] = this.keySequence[e.code];
  }

  onKeyUp(e: KeyboardEvent) {
    if (this.ignoreKeyEvent) {
      return;
    }
    e.preventDefault();
    delete this.keys[e.code];
  }

  onMouseMove(e: MouseEvent) {
    e.preventDefault();
    this.mousePoint.assign(e.clientX, e.clientY);
  }

  get moveVectorForKeyboard() {
    let v = new Vector3();
    let d = this.keys["ShiftLeft"] || this.keys["ShiftRight"] ? 2 : 1;

    if (this.keys["ArrowLeft"]) {
      v.assign(d, 0, -d);
      if (this.keys["ArrowDown"]) {
        v.rotateY([0, 0, 0], 45);
      } else if (this.keys["ArrowUp"]) {
        v.rotateY([0, 0, 0], -45);
      }
    } else if (this.keys["ArrowUp"]) {
      v.assign(d, 0, d);
      if (this.keys["ArrowLeft"]) {
        v.rotateY([0, 0, 0], 45);
      } else if (this.keys["ArrowRight"]) {
        v.rotateY([0, 0, 0], -45);
      }
    } else if (this.keys["ArrowRight"]) {
      v.assign(-d, 0, d);
      if (this.keys["ArrowUp"]) {
        v.rotateY([0, 0, 0], 45);
      } else if (this.keys["ArrowDown"]) {
        v.rotateY([0, 0, 0], -45);
      }
    } else if (this.keys["ArrowDown"]) {
      v.assign(-d, 0, -d);
      if (this.keys["ArrowLeft"]) {
        v.rotateY([0, 0, 0], 45);
      } else if (this.keys["ArrowRight"]) {
        v.rotateY([0, 0, 0], -45);
      }
    }

    v.rotateY([0, 0, 0], this.ge.camera.rotation);
    return v;
  }

  update(ge: Engine) {
    this.padL.update(ge);
    this.padR.update(ge);

    if (this.autoFire) {
      this.autoFireElapsed += ge.dt;
      if (this.autoFireInterval < this.autoFireElapsed) {
        if (this.keys["Space"]) {
          this.keys["Space"]++;
        }
        if (this.padR.inTouch) {
          this.padR.seq++;
        }
        this.autoFireElapsed = this.autoFireElapsed % this.autoFireInterval;
      }
    }
  }
}
