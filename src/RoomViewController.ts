import Engine from './Engine';
import Stage from './Stage';
import Player from './Player';
import Shot from './Shot';
import { Enemies }  from './Enemy';
import Server from './Server';
import { debugView } from './DebugView';
import type { ViewController } from './ViewController';

export default class RoomViewController implements ViewController {
  el: HTMLElement;
  canvas: HTMLCanvasElement | null = null;
  ge: Engine | null = null;

  constructor() {
    this.el = document.createElement("div");
    this.el.style.width = "100vw";
    this.el.style.height = "100vh";

    window.addEventListener("resize", this.onWindowResize.bind(this));
  }

  async viewWillAppear() {
    this.canvas = document.createElement("canvas") as HTMLCanvasElement;
    if (!this.canvas) {
      throw new Error("Could not create canvas. This care for annoying typescript. Almosrt never happen.");
    }
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;

    const gl = this.canvas.getContext("webgl2") as WebGL2RenderingContext;
    if (!gl) {
      throw new Error("Unable to initialize WebGL. Your browser or machine may not support it.");
    }

    this.el.appendChild(this.canvas);

    if (import.meta.env.VITE_DEBUG_VIEW) {
      this.el.appendChild(debugView.el);
    }

    const srv = new Server();
    this.ge = new Engine(gl, srv);

    this.el.appendChild(this.ge.uiView.el);

    const ge = this.ge;

    const stage = new Stage(ge);
    const shot = new Shot(ge, stage);
    const player = new Player(ge, shot, stage);
    const enemies = new Enemies(ge);

    ge.run((ge: Engine) => {
      stage.update(ge);
      shot.update(ge);
      player.update(ge);
      enemies.update(ge);

      stage.render(ge);
      shot.render(ge);
      player.render(ge);
      enemies.render(ge);
    });

    ge.srv.connect();
  }

  async viewDidAppear() {
    // Suppress viewport collapsing after transtion from top to room view with software keyboard is left open.
    [...Array(14)].forEach((_, i) => setTimeout(this.onWindowResize.bind(this), Math.min(Math.pow(2, i), 1000)));
  }

  async viewDidDisappear() {
    if (this.canvas) {
      this.el.removeChild(this.canvas);
      this.canvas = null;
    }
    if (this.ge) {
      this.el.removeChild(this.ge.uiView.el);
      this.ge.destroy();
      this.ge = null;
    }
    if (import.meta.env.VITE_DEBUG_VIEW) {
      this.el.removeChild(debugView.el);
    }
  }

  onWindowResize() {
    if (this.canvas) {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    }
  }
}
