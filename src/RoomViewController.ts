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
  canvas: HTMLCanvasElement;
  ge: Engine;

  constructor() {
    this.el = document.createElement("div");
    this.el.style.width = "100vw";
    this.el.style.height = "100vh";

    this.canvas = document.createElement("canvas") as HTMLCanvasElement;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;

    this.onWindowResize = this.onWindowResize.bind(this);
    window.addEventListener("resize", this.onWindowResize);

    const gl = this.canvas.getContext("webgl2") as WebGL2RenderingContext;
    if (!gl) {
      throw new Error("Unable to initialize WebGL. Your browser or machine may not support it.");
    }

    this.el.appendChild(this.canvas);

    if (import.meta.env.VITE_DEBUG_VIEW) {
      document.body.appendChild(debugView.el);
    }

    const srv = new Server();
    this.ge = new Engine(gl, srv);

    this.el.appendChild(this.ge.uiView.el);
  }

  destroy() {
    window.removeEventListener("resize", this.onWindowResize);
  }

  viewWillAppear() {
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

  onWindowResize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }
}
