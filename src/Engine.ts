import Camera from './Camera';

export interface Model {
  initShader(gl: WebGL2RenderingContext): unknown;
  initBuffer(gl: WebGL2RenderingContext): unknown;
  update(ge: Engine): void;
  render(ge: Engine): void;
}

export default class Engine {
  gl: WebGL2RenderingContext;
  shaderCache: Record<string, unknown>;
  bufferCache: Record<string, unknown>;
  camera: Camera;
  start: number;
  dt: number;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;

    this.shaderCache = {};
    this.bufferCache = {};

    this.camera = new Camera();

    this.start = 0;
    this.dt = 0;
  }

  initShader<T>(model: Model): T {
    if (this.shaderCache[model.constructor.name])
      return this.shaderCache[model.constructor.name] as T;
    return model.initShader(this.gl) as T;
  }

  initBuffer<T>(model: Model): T {
    if (this.bufferCache[model.constructor.name])
      return this.bufferCache[model.constructor.name] as T;
    return model.initBuffer(this.gl) as T;
  }

  run(update: (ge: Engine) => void) {
    const gl = this.gl;

    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);

    const render = (timestamp: number) => {
      this.dt = timestamp - this.start || timestamp;
      this.start = timestamp;

      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      this.camera.update(this);

      update(this);

      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }
}
