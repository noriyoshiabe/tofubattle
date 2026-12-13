import { Vector3, Vector2 } from "./Matrix";
import Engine from "./Engine";
import Pad from "./Pad";
import { PlaneAtInfinity } from "./Geometry";
import { isPC } from "./Util";

export default class Controller {
  ge: Engine;
  keys: Set<string> = new Set();
  mousePoint: Vector2 = new Vector2();
  mouseDown: boolean = false;
  autoFire: boolean = false;
  // Each increment is one shot. Bumped right away when firing starts, then every auto fire interval while it continues.
  fireSeq: number = 0;
  ignoreKeyEvent: boolean = false;
  padL: Pad;
  padR: Pad;
  autoFireElapsed: number = 0;
  xzPlane: PlaneAtInfinity = new PlaneAtInfinity([0, 0, 0], [0, 1, 0]);
  _enable: boolean = false;

  constructor(ge: Engine) {
    this.ge = ge;

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);

    this.onBlur = this.onBlur.bind(this);
    window.addEventListener("blur", this.onBlur);

    this.onMouseMove = this.onMouseMove.bind(this);
    this.ge.gl.canvas.addEventListener("mousemove", this.onMouseMove as EventListener);

    // On touch devices, tapping the canvas emits compatibility mouse events, which would fire toward the tapped point.
    if (isPC()) {
      this.onMouseDown = this.onMouseDown.bind(this);
      this.onMouseUp = this.onMouseUp.bind(this);
      this.onContextMenu = this.onContextMenu.bind(this);
      this.ge.canvas.addEventListener("mousedown", this.onMouseDown);
      window.addEventListener("mouseup", this.onMouseUp);
      this.ge.canvas.addEventListener("contextmenu", this.onContextMenu);
    }

    this.padL = new Pad({location: "left"});
    this.padR = new Pad({location: "right", normalize: true});
  }

  destroy() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);

    this.ge.gl.canvas.removeEventListener("mousemove", this.onMouseMove as EventListener);

    if (isPC()) {
      this.ge.canvas.removeEventListener("mousedown", this.onMouseDown);
      window.removeEventListener("mouseup", this.onMouseUp);
      this.ge.canvas.removeEventListener("contextmenu", this.onContextMenu);
    }
  }

  // Enabled at the start of each session but not on respawn, so the auto fire toggle carries over to a revenge.
  set enable(enable: boolean) {
    this._enable = enable;
    this.autoFire = false;
    this.mouseDown = false;
    this.padL.hidden = !enable;
    this.padR.hidden = !enable;

    if (isPC()) {
      this.ge.canvas.style.cursor = enable ? "crosshair" : "";
    }
  }

  get firing() {
    return this.autoFire || this.mouseDown;
  }

  onKeyDown(e: KeyboardEvent) {
    if (!this._enable) {
      return;
    }
    if (this.ignoreKeyEvent) {
      return;
    }
    e.preventDefault();

    if (this.keys.has(e.code)) {
      return;
    }
    this.keys.add(e.code);

    if (e.code == "Space") {
      this.toggleAutoFire();
    }
  }

  onKeyUp(e: KeyboardEvent) {
    if (!this._enable) {
      return;
    }
    if (this.ignoreKeyEvent) {
      return;
    }
    e.preventDefault();
    this.keys.delete(e.code);
  }

  // Keyup and mouseup are not delivered once the window loses focus, so the keys would stay pressed.
  onBlur() {
    this.keys.clear();
    this.mouseDown = false;
  }

  onMouseMove(e: MouseEvent) {
    if (!this._enable) {
      return;
    }
    e.preventDefault();
    this.mousePoint.assign(e.clientX, e.clientY);
  }

  onMouseDown(e: MouseEvent) {
    if (!this._enable || e.button != 0) {
      return;
    }
    e.preventDefault();
    this.mousePoint.assign(e.clientX, e.clientY);
    if (!this.firing) {
      this.fireSeq++;
    }
    this.mouseDown = true;
  }

  onMouseUp(e: MouseEvent) {
    if (e.button == 0) {
      this.mouseDown = false;
    }
  }

  onContextMenu(e: MouseEvent) {
    if (this._enable) {
      e.preventDefault();
    }
  }

  toggleAutoFire() {
    if (!this.firing) {
      this.fireSeq++;
    }
    this.autoFire = !this.autoFire;
  }

  moveVectorForKeyboard() {
    const pressed = (...codes: string[]) => codes.some((code) => this.keys.has(code)) ? 1 : 0;
    const right = pressed("ArrowRight", "KeyD") - pressed("ArrowLeft", "KeyA");
    const up = pressed("ArrowUp", "KeyW") - pressed("ArrowDown", "KeyS");

    // On the field, screen up is the (1, 0, 1) direction and screen right is (-1, 0, 1).
    const v = new Vector3(up - right, 0, up + right);

    v.normalize();
    v.scale(this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") ? 0.5 : 1);

    return v;
  }

  shotVectorForMouse(from: Vector3) {
    const projectedFrom = this.ge.camera.project(from);
    const vFrom = this.ge.camera.raycast(projectedFrom, this.xzPlane)!;
    let v = this.ge.camera.raycast(this.mousePoint, this.xzPlane)!;
    v.subtract(vFrom);
    v.normalize();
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

    this.autoFireElapsed += ge.dt;
    if (this.ge.config.autoFire.interval < this.autoFireElapsed) {
      if (this.firing) {
        this.fireSeq++;
      }
      if (this.padR.inTouch) {
        this.padR.seq++;
      }
      this.autoFireElapsed = this.autoFireElapsed % this.ge.config.autoFire.interval;
    }
  }
}
