import Engine from './Engine';
import Stage from './Stage';
import Player from './Player';
import Shot from './Shot';
import { Enemies }  from './Enemy';
import Server from './Server';
import { Setting } from './Setting';
import { debugView } from './DebugView';
import type { ViewController } from './ViewController';
import StageRenderer from './StageRenderer';
import AxisRenderer from './AxisRenderer';
import TofuRenderer from './TofuRenderer';
import InfoTipRenderer from './InfoTipRenderer';
import DamageDisplayRenderer from './DamageDisplayRenderer';
import ShotRenderer from './ShotRenderer';

export default class RoomViewController implements ViewController {
  el: HTMLElement;
  canvas: HTMLCanvasElement | null = null;
  ge: Engine | null = null;

  constructor() {
    this.el = document.createElement("div");
    this.el.style.width = "100%";
    this.el.style.height = "100%";

    this.onWindowResize = this.onWindowResize.bind(this);
    window.addEventListener("resize", this.onWindowResize);
  }

  destroy() {
    window.removeEventListener("resize", this.onWindowResize);
  }

  render() {
    this.canvas = document.createElement("canvas") as HTMLCanvasElement;
    if (!this.canvas) {
      throw new Error("Could not create canvas. This care for annoying typescript. Almosrt never happen.");
    }
    this.canvas.width = window.innerWidth * window.devicePixelRatio;
    this.canvas.height = window.innerHeight * window.devicePixelRatio;
    this.canvas.style.width = window.innerWidth + "px";
    this.canvas.style.height = window.innerHeight + "px";

    const gl = this.canvas.getContext("webgl2") as WebGL2RenderingContext;
    if (!gl) {
      throw new Error("Unable to initialize WebGL. Your browser or machine may not support it.");
    }

    this.el.appendChild(this.canvas);

    if (import.meta.env.VITE_DEBUG_VIEW) {
      this.el.appendChild(debugView.el);
    }

    const setting = new Setting();
    const srv = new Server(setting);
    this.ge = new Engine(gl, setting);

    this.el.appendChild(this.ge.uiView.el);

    const ge = this.ge;

    const stage = new Stage(ge);
    const shot = new Shot(ge, srv, stage);
    const player = new Player(ge, srv, stage, shot);
    const enemies = new Enemies(ge, srv);

    ge.registerRenderer(new StageRenderer(ge));
    ge.registerRenderer(new AxisRenderer(ge));
    ge.registerRenderer(new ShotRenderer(ge));
    ge.registerRenderer(new TofuRenderer(ge));
    ge.registerRenderer(new InfoTipRenderer(ge));
    ge.registerRenderer(new DamageDisplayRenderer(ge));

    ge.appendModel(stage);
    ge.appendModel(player);
    ge.appendModel(enemies);
    ge.appendModel(shot);

    ge.run();
    srv.connect();
  }

  onWindowResize() {
    if (this.canvas) {
      this.canvas.width = window.innerWidth * window.devicePixelRatio;
      this.canvas.height = window.innerHeight * window.devicePixelRatio;
      this.canvas.style.width = window.innerWidth + "px";
      this.canvas.style.height = window.innerHeight + "px";
    }
  }
}
