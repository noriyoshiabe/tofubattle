import { Vector3, Vector2 } from "./Matrix";
import Engine from './Engine';
import Pad from './Pad';

export type MoveMode = "screen" | "pad";
export type ShotMode = "screen" | "pad";

export default class Controller {
  ge: Engine;
  keys: Record<string, number | undefined> = {};
  keySequence: Record<string, number | undefined> = {};
  touches: Array<number> = [];
  toucheSequence: number = 0;
  touchCount: number = 0;
  touchMovePoint: Vector2 = new Vector2();
  touchShotPoints: Vector2[] = [];
  ignoreKeyEvent: boolean = false;
  padL: Pad;
  padR: Pad;
  moveMode: MoveMode = "screen";
  shotMode: ShotMode = "pad";
  autoFire: boolean = false;
  autoFireElapsed: number = 0;
  autoFireInterval: number = 125;

  constructor(ge: Engine) {
    this.ge = ge;
    this.ge.gl.canvas.addEventListener("touchstart", this.onTouchStart.bind(this) as EventListener);
    this.ge.gl.canvas.addEventListener("touchend", this.onTouchEnd.bind(this) as EventListener);
    this.ge.gl.canvas.addEventListener("touchmove", this.onTouchMove.bind(this) as EventListener);

    window.addEventListener("keydown", this.onKeyDown.bind(this));
    window.addEventListener("keyup", this.onKeyUp.bind(this));
    this.ge.gl.canvas.addEventListener("mousemove", this.onMouseMove.bind(this) as EventListener);

    this.padL = new Pad({location: "left"});
    this.ge.uiView.el.appendChild(this.padL.el);
    this.padR = new Pad({location: "right", normalize: true});
    this.ge.uiView.el.appendChild(this.padR.el);
  }

  get hasShotTouch() {
    return (this.moveMode == "screen" ? 1 : 0) < this.touchCount;
  }

  onTouchStart(e: TouchEvent) {
    e.preventDefault();

    if (this.touchCount == 0) {
      this.touchMovePoint = this.touchToVec2(e.targetTouches[0]);
    }

    this.touches[0] = ++this.toucheSequence;
    this.touchCount = e.targetTouches.length;

    if (this.moveMode == "screen") {
      if (1 < this.touchCount) {
        this.touchShotPoints = [];
        for (let i = 1; i < e.targetTouches.length; i++) {
          const t = e.targetTouches[i];
          this.touchShotPoints.push(this.touchToVec2(t));
        }
      }
    } else {
      this.touchShotPoints = [];
      for (let i = 0; i < e.targetTouches.length; i++) {
        const t = e.targetTouches[i];
        this.touchShotPoints.push(this.touchToVec2(t));
      }
    }
  }

  onTouchEnd(e: TouchEvent) {
    e.preventDefault();

    this.touches[0] = 0;
    this.touchCount = e.targetTouches.length;
  }

  onTouchMove(e: TouchEvent) {
    e.preventDefault();
    this.touchMovePoint = this.touchToVec2(e.targetTouches[0]);

    if (this.moveMode == "screen") {
      if (1 < this.touchCount) {
        this.touchShotPoints = [];
        for (let i = 1; i < e.targetTouches.length; i++) {
          const t = e.targetTouches[i];
          this.touchShotPoints.push(this.touchToVec2(t));
        }
      }
    } else {
      this.touchShotPoints = [];
      for (let i = 0; i < e.targetTouches.length; i++) {
        const t = e.targetTouches[i];
        this.touchShotPoints.push(this.touchToVec2(t));
      }
    }
  }

  touchToVec2(t: Touch) {
    return new Vector2(t.clientX, t.clientY);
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
    this.touchShotPoints[0] = new Vector2(e.clientX, e.clientY);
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

  get moveVectorForPad() {
    // TODO: Adjust direction for isometric view.
    let v = new Vector3();
    v.assign(-this.padL.v.x, 0, -this.padL.v.y);
    v.rotateY([0, 0, 0], 45 + this.ge.camera.rotation);
    return v;
  }

  update(ge: Engine) {
    this.padL.update(ge, this.moveMode != "pad");
    this.padR.update(ge, this.shotMode != "pad");

    if (this.autoFire) {
      this.autoFireElapsed += ge.dt;
      if (this.autoFireInterval < this.autoFireElapsed) {
        if (this.keys["Space"]) {
          this.keys["Space"]++;
        }
        if (this.touches[0]) {
          this.touches[0]++;
        }
        if (this.padR.inTouch) {
          this.padR.seq++;
        }
        this.autoFireElapsed = this.autoFireElapsed % this.autoFireInterval;
      }
    }
  }
}
