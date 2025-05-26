import Engine from './Engine';
import Scene from './Scene';
import Axis from './Axis';
import Player from './Player';
import Shot from './Shot';
import { Enemies }  from './Enemy';
import Server from './Server';
import { debugView } from './DebugView';
import UIView from './UIView';

const canvas = document.createElement("canvas") as HTMLCanvasElement;
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

window.addEventListener("resize", () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});

document.body.style.margin = "0";
document.body.appendChild(canvas)

if (import.meta.env.VITE_DEBUG_VIEW) {
  document.body.appendChild(debugView.el);
}

const gl = canvas.getContext("webgl2") as WebGL2RenderingContext;
if (!gl) {
  throw new Error("Unable to initialize WebGL. Your browser or machine may not support it.");
}

const srv = new Server();
const ge = new Engine(gl, srv);

const uiView = new UIView(ge);
ge.uiView = uiView;

document.body.appendChild(uiView.el);

const scene = new Scene(ge);
const axis = new Axis(ge);
const shot = new Shot(ge, scene);
const player = new Player(ge, shot, scene);
const enemies = new Enemies(ge);

uiView.setting.player = player;
uiView.setting.shot = shot;

ge.run((ge: Engine) => {
  scene.update(ge);
  axis.update(ge);
  shot.update(ge);
  player.update(ge);
  enemies.update(ge);

  scene.render(ge);
  axis.render(ge);
  shot.render(ge);
  player.render(ge);
  enemies.render(ge);
});

srv.connect();
