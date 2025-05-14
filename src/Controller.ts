import { vec2, vec3, glMatrix } from "gl-matrix";
import Engine from './Engine';

export default class Controller {
  keys: Record<string, number> = {};
  keySequence: Record<string, number> = {};
  touches: Array<number> = [];
  toucheSequence: number = 0;
  touchCount: number = 0;
  touchMovePoint: vec2 = vec2.create();
  touchShotPoint: vec2 = vec2.create();

  constructor({gl}: Engine) {
    window.addEventListener("keydown", this.onKeyDown.bind(this));
    window.addEventListener("keyup", this.onKeyUp.bind(this));
    gl.canvas.addEventListener("mousemove", this.onMouseMove.bind(this) as EventListener);
    gl.canvas.addEventListener("touchstart", this.onTouchStart.bind(this) as EventListener);
    gl.canvas.addEventListener("touchend", this.onTouchEnd.bind(this) as EventListener);
    gl.canvas.addEventListener("touchmove", this.onTouchMove.bind(this) as EventListener);
  }

  onKeyDown(e: KeyboardEvent) {
    e.preventDefault();

    if (this.keys[e.code]) {
      return;
    }

    this.keySequence[e.code] ||= 0;
    this.keySequence[e.code] = this.keySequence[e.code] + 1;
    this.keys[e.code] = this.keySequence[e.code];
  }

  onKeyUp(e: KeyboardEvent) {
    e.preventDefault();
    delete this.keys[e.code];
  }

  onMouseMove(e: MouseEvent) {
    e.preventDefault();
    this.touchShotPoint = vec2.fromValues(e.clientX, e.clientY);
  }

  onTouchStart(e: TouchEvent) {
    e.preventDefault();

    if (this.touchCount == 0) {
      this.touchMovePoint = vec2.fromValues(e.targetTouches[0].clientX, e.targetTouches[0].clientY);
    }

    this.touches[0] = this.toucheSequence++;
    this.touchCount = e.targetTouches.length;

    if (1 < this.touchCount) {
      this.touchShotPoint = vec2.fromValues(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    }
  }

  onTouchEnd(e: TouchEvent) {
    e.preventDefault();

    this.touches[0] = 0;
    this.touchCount = e.targetTouches.length;
  }

  onTouchMove(e: TouchEvent) {
    e.preventDefault();
    this.touchMovePoint = vec2.fromValues(e.targetTouches[0].clientX, e.targetTouches[0].clientY);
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
    return v;
  }
}
