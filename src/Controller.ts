import { Vector3, Vector2 } from "./Matrix";
import Engine from './Engine';
import Pad from './Pad';
import { PlaneAtInfinity } from "./Geometry";
import { Setting } from "./Setting";
import type { SettingAttribute, SettingObserver } from "./Setting";

export default class Controller implements SettingObserver {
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
  xzPlane: PlaneAtInfinity = new PlaneAtInfinity([0, 0, 0], [0, 1, 0]);

  constructor(ge: Engine) {
    this.ge = ge;

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);

    this.onMouseMove = this.onMouseMove.bind(this);
    this.ge.gl.canvas.addEventListener("mousemove", this.onMouseMove as EventListener);

    this.preventDefault = this.preventDefault.bind(this);
    this.ge.gl.canvas.addEventListener("touchstart", this.preventDefault);
    this.ge.gl.canvas.addEventListener("touchmove", this.preventDefault);
    this.ge.gl.canvas.addEventListener("touchend", this.preventDefault);

    this.padL = new Pad({location: "left"});
    this.padR = new Pad({location: "right", normalize: true});

    this.autoFire = this.ge.setting.autoFire;
    this.autoFireInterval = this.ge.setting.autoFireInterval;

    this.ge.setting.addObserver(this);
  }

  destroy() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);

    this.ge.gl.canvas.removeEventListener("mousemove", this.onMouseMove as EventListener);
    this.ge.gl.canvas.removeEventListener("touchstart", this.preventDefault);
    this.ge.gl.canvas.removeEventListener("touchmove", this.preventDefault);
    this.ge.gl.canvas.removeEventListener("touchend", this.preventDefault);

    this.ge.setting.removeObserver(this);
  }

  preventDefault(e: Event) {
    e.preventDefault();
  }

  onSettingChange(setting: Setting, attribute: SettingAttribute) {
    switch (attribute) {
    case "autoFire":
      this.autoFire = setting.autoFire;
      break;
    case "autoFireInterval":
      this.autoFireInterval = setting.autoFireInterval;
      break;
    }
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

  moveVectorForKeyboard() {
    let v = new Vector3();

    if (this.keys["ArrowLeft"]) {
      v.assign(1, 0, -1);
      if (this.keys["ArrowDown"]) {
        v.rotateY([0, 0, 0], 45);
      } else if (this.keys["ArrowUp"]) {
        v.rotateY([0, 0, 0], -45);
      }
    } else if (this.keys["ArrowUp"]) {
      v.assign(1, 0, 1);
      if (this.keys["ArrowLeft"]) {
        v.rotateY([0, 0, 0], 45);
      } else if (this.keys["ArrowRight"]) {
        v.rotateY([0, 0, 0], -45);
      }
    } else if (this.keys["ArrowRight"]) {
      v.assign(-1, 0, 1);
      if (this.keys["ArrowUp"]) {
        v.rotateY([0, 0, 0], 45);
      } else if (this.keys["ArrowDown"]) {
        v.rotateY([0, 0, 0], -45);
      }
    } else if (this.keys["ArrowDown"]) {
      v.assign(-1, 0, -1);
      if (this.keys["ArrowLeft"]) {
        v.rotateY([0, 0, 0], 45);
      } else if (this.keys["ArrowRight"]) {
        v.rotateY([0, 0, 0], -45);
      }
    }

    v.normalize();
    v.scale(this.keys["ShiftLeft"] || this.keys["ShiftRight"] ? 1 : 0.5);

    return v;
  }

  shotVectorForMouse(from: Vector3) {
    let _from = from.clone();
    _from.y = 0;
    let v = this.ge.camera.raycast(this.mousePoint, this.xzPlane)!;
    v.subtract(_from);
    return v;
  }

  moveVectorForPad() {
    const vFrom = this.ge.camera.raycast(this.padL.center, this.xzPlane)!;
    let v = this.ge.camera.raycast(this.padL.point, this.xzPlane)!;
    v.subtract(vFrom);
    v.normalize();
    v.scale(this.padL.velocity);
    return v;
  }

  shotVectorForPad() {
    const vFrom = this.ge.camera.raycast(this.padR.center, this.xzPlane)!;
    let v = this.ge.camera.raycast(this.padR.point, this.xzPlane)!;
    v.subtract(vFrom);
    v.normalize();
    v.scale(this.padR.velocity);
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
