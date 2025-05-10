import Camera from './Camera';

export interface Model {
  initShader(gl: WebGL2RenderingContext): unknown;
  initBuffer(gl: WebGL2RenderingContext): unknown;
  update(dt: number): void;
  render(gl: WebGL2RenderingContext, camera: Camera): void;
}

export default class Engine {
  gl: WebGL2RenderingContext;
  shaderCache: Record<string, unknown>;
  bufferCache: Record<string, unknown>;
  start: number;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;

    this.shaderCache = {};
    this.bufferCache = {};

    this.start = 0;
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

  run(update: (gl: WebGL2RenderingContext, dt: number) => void) {
    const gl = this.gl;

    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);

    const render = (timestamp: number) => {
      const dt = timestamp - this.start || timestamp;

      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      update(this.gl, dt);

      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }
}
