import Camera from './Camera';
import Controller from './Controller';
import { Collider } from './Collider';
import UIView from "./UIView";
import { Setting } from './Setting';
import type { Renderer } from "./Renderer";
import Model from "./Model";

export default class Engine {
  gl: WebGL2RenderingContext;
  setting: Setting;
  camera: Camera;
  controller: Controller;
  uiView: UIView;
  now: number = 0;
  dt: number = 0;
  colliders: Record<string, Array<Collider> | undefined> = {};
  renderers: Renderer[] = [];
  models: Model[] = [];

  constructor(gl: WebGL2RenderingContext, setting: Setting) {
    this.gl = gl;
    this.setting = setting;

    this.camera = new Camera(this);
    this.controller = new Controller(this);
    this.uiView = new UIView(this);
  }

  destroy() {
    this.controller.destroy();
  }

  registerRenderer(renderer: Renderer) {
    this.renderers.push(renderer);
  }

  appendModel(model: Model) {
    this.models.push(model);
  }

  removeModel(model: Model) {
    this.models = this.models.filter((m) => m !== model);
  }

  run() {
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
      this.controller.update(this);

      const modelsByRenderer: Record<string, Array<Model>> = {}
      const updateRecursively = (m: Model) => {
        m.update(this);

        if (m.rendererClass) {
          modelsByRenderer[m.rendererClass.name] ||= [];
          modelsByRenderer[m.rendererClass.name].push(m);
        }

        m.children.forEach((m) => updateRecursively(m));
      };

      this.models.forEach((m) => updateRecursively(m));
      this.renderers.forEach((r) => r.render(this, modelsByRenderer[r.constructor.name] || []));

      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }

  registerCollider(collider: Collider) {
    this.colliders[collider.target.constructor.name] ||= [];
    this.colliders[collider.target.constructor.name]?.push(collider);
  }

  unregisterCollider(collider: Collider) {
    this.colliders[collider.target.constructor.name] = (this.colliders[collider.target.constructor.name] ?? []).filter((c) => {
      return c !== collider;
    });;
  }

  queryrColliders(targetClass: new (...args: any[]) => any) {
    return this.colliders[targetClass.name] ?? [];
  }
}
