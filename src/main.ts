import Engine from './Engine';
import Camera from './Camera';
import Scene from './Scene';
import Axis from './Axis';
import Tofu from './Tofu';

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

const camera = new Camera(gl);
const scene = new Scene(ge);
const axis = new Axis(ge);
const tofu = new Tofu(ge);

ge.run((gl: WebGL2RenderingContext, dt: number) => {
  camera.update(dt);
  scene.update(dt);
  axis.update(dt);
  tofu.update(dt);

  scene.render(gl, camera);
  axis.render(gl, camera);
  tofu.render(gl, camera);
});
