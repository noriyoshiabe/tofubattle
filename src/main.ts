import Engine from './Engine';
import Scene from './Scene';
import Axis from './Axis';
import Tofu from './Tofu';
import Shot from './Shot';
import Server from './Server';
import CommTest from './CommTest';

const canvas = document.createElement("canvas") as HTMLCanvasElement;
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

window.addEventListener("resize", () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});

document.body.style.margin = "0";
document.body.appendChild(canvas);

const gl = canvas.getContext("webgl2") as WebGL2RenderingContext;
if (!gl) {
  throw new Error("Unable to initialize WebGL. Your browser or machine may not support it.");
}

const ge = new Engine(gl);

const scene = new Scene(ge);
const axis = new Axis(ge);
const shot = new Shot(ge);
const tofu = new Tofu(ge, shot);

ge.run((ge: Engine) => {
  scene.update(ge);
  axis.update(ge);
  tofu.update(ge);
  shot.update(ge);

  scene.render(ge);
  axis.render(ge);
  tofu.render(ge);
  shot.render(ge);
});

const srv = new Server();
if (import.meta.env.VITE_COMM_TEST) {
  srv.addObserver(new CommTest(srv));
}
srv.connect();
