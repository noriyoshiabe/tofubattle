import { vec3, glMatrix } from "gl-matrix";
import Engine from './Engine';

export default class Controller {
  keys: Record<string, number> = {};
  keySequence: Record<string, number> = {};
  touches: Array<number> = [];
  toucheSequence: number = 0;

  constructor({gl}: Engine) {
    window.addEventListener("keydown", this.onKeyDown.bind(this));
    window.addEventListener("keyup", this.onKeyUp.bind(this));
    gl.canvas.addEventListener("touchstart", this.onTouchStart.bind(this));
    gl.canvas.addEventListener("touchend", this.onTouchEnd.bind(this));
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

  onTouchStart(e: Event) {
    e.preventDefault();
    // TODO multi touch
    this.touches[0] = ++this.toucheSequence;
  }

  onTouchEnd(e: Event) {
    e.preventDefault();
    // TODO multi touch
    this.touches[0] = 0;
  }

  get moveVectorForKeyboard() {
    let v = vec3.fromValues(0, 0, 0);
    if (this.keys["KeyD"]) {
      v = vec3.fromValues(0, 0, 1);
      if (this.keys["KeyS"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyC"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["KeyC"]) {
      v = vec3.fromValues(-1, 0, 0);
      if (this.keys["KeyD"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyX"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["KeyX"]) {
      v = vec3.fromValues(0, 0, -1);
      if (this.keys["KeyC"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyS"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["KeyS"]) {
      v = vec3.fromValues(1, 0, 0);
      if (this.keys["KeyX"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyD"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    }
    return v;
  }
}
