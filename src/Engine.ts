import { vec3, glMatrix } from "gl-matrix";
import Camera from './Camera';
import { Collider } from './Collider';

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
  now: number;
  dt: number;
  keys: Record<string, number>;
  keySequence: Record<string, number>;
  colliderMap: Record<string, Array<Collider>>;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;

    this.shaderCache = {};
    this.bufferCache = {};

    this.camera = new Camera();

    this.now = 0;
    this.dt = 0;

    this.keys = {};
    this.keySequence = {};

    window.addEventListener("keydown", (e) => {
      if (this.keys[e.code]) {
        return;
      }
      this.keySequence[e.code] ||= 0;
      this.keySequence[e.code] = this.keySequence[e.code] + 1;
      this.keys[e.code] = this.keySequence[e.code];
    });

    window.addEventListener("keyup", (e) => {
      delete this.keys[e.code];
    });

    this.colliderMap = {};
  }

  run(update: (ge: Engine) => void) {
    const gl = this.gl;

    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const render = (timestamp: number) => {
      this.dt = timestamp - this.now || timestamp;
      this.now = timestamp;

      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      this.camera.update(this);

      update(this);

      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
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

  get moveVectorForKeyboard() {
    let v = vec3.fromValues(0, 0, 0);
    if (this.keys["KeyD"]) {
      v = vec3.fromValues(0, 0, 1);
      if (this.keys["KeyS"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyC"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["KeyC"]) {
      v = vec3.fromValues(-1, 0, 0);
      if (this.keys["KeyD"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyX"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["KeyX"]) {
      v = vec3.fromValues(0, 0, -1);
      if (this.keys["KeyC"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyS"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["KeyS"]) {
      v = vec3.fromValues(1, 0, 0);
      if (this.keys["KeyX"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyD"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    }
    return v;
  }

  registerCollider(collider: Collider) {
    this.colliderMap[collider.target.constructor.name] ||= [];
    this.colliderMap[collider.target.constructor.name].push(collider);
  }

  unregisterCollider(collider: Collider) {
    this.colliderMap[collider.target.constructor.name] = (this.colliderMap[collider.target.constructor.name] ?? []).filter((c) => {
      return c !== collider;
    });;
  }

  queryrColliders(targetClass: new (...args: any[]) => any) {
    return this.colliderMap[targetClass.name] ?? [];
  }
}
