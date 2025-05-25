import { vec2, vec3, glMatrix } from "gl-matrix";
import Engine from './Engine';

export default class Controller {
  ge: Engine;
  keys: Record<string, number | undefined> = {};
  keySequence: Record<string, number | undefined> = {};
  touches: Array<number> = [];
  toucheSequence: number = 0;
  touchCount: number = 0;
  touchMovePoint: vec2 = vec2.create();
  touchShotPoints: vec2[] = [];
  ignoreKeyEvent: boolean = false;

  constructor(ge: Engine) {
    this.ge = ge;
    this.ge.gl.canvas.addEventListener("touchstart", this.onTouchStart.bind(this) as EventListener);
    this.ge.gl.canvas.addEventListener("touchend", this.onTouchEnd.bind(this) as EventListener);
    this.ge.gl.canvas.addEventListener("touchmove", this.onTouchMove.bind(this) as EventListener);

    window.addEventListener("keydown", this.onKeyDown.bind(this));
    window.addEventListener("keyup", this.onKeyUp.bind(this));
    this.ge.gl.canvas.addEventListener("mousemove", this.onMouseMove.bind(this) as EventListener);
  }

  onTouchStart(e: TouchEvent) {
    e.preventDefault();

    if (this.touchCount == 0) {
      this.touchMovePoint = this.touchToVec2(e.targetTouches[0]);
    }

    this.touches[0] = ++this.toucheSequence;
    this.touchCount = e.targetTouches.length;

    if (1 < this.touchCount) {
      this.touchShotPoints = [];
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (e.targetTouches[0].identifier != t.identifier) {
          this.touchShotPoints.push(this.touchToVec2(t));
        }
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
  }

  touchToVec2(t: Touch) {
    return vec2.fromValues(t.clientX, t.clientY);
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
    this.touchShotPoints[0] = vec2.fromValues(e.clientX, e.clientY);
  }

  get moveVectorForKeyboard() {
    let v = vec3.create();
    let d = this.keys["ShiftLeft"] || this.keys["ShiftRight"] ? 2 : 1;

    if (this.keys["ArrowLeft"]) {
      v = vec3.fromValues(d, 0, -d);
      if (this.keys["ArrowDown"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["ArrowUp"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["ArrowUp"]) {
      v = vec3.fromValues(d, 0, d);
      if (this.keys["ArrowLeft"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["ArrowRight"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["ArrowRight"]) {
      v = vec3.fromValues(-d, 0, d);
      if (this.keys["ArrowUp"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["ArrowDown"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["ArrowDown"]) {
      v = vec3.fromValues(-d, 0, -d);
      if (this.keys["ArrowLeft"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["ArrowRight"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    }

    vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(this.ge.camera.rotation));
    return v;
  }
}
