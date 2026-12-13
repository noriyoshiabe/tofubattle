import Camera from "./Camera";
import Controller from "./Controller";
import UIView from "./UIView";
import Setting from "./Setting";
import Config from "./Config";
import type { Renderer } from "./Renderer";
import Model from "./Model";

export default class Engine {
  gl: WebGL2RenderingContext;
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  setting: Setting;
  config: Config;
  camera: Camera;
  controller: Controller;
  uiView: UIView;
  now: number = 0;
  dt: number = 0;
  timeOffset: number = 0;
  ct: number = 0;
  renderers: Renderer[] = [];
  rendererByClassName: Record<string, Renderer> = {};
  models: Model[] = [];
  modelsByClassName: Record<string, Model[] | undefined> = {};
  modelsByTagName: Record<string, Model[] | undefined> = {};
  _exit: boolean = true;
  requestID: number = 0;

  constructor(setting: Setting, config: Config) {
    this.el = document.createElement("div");
    this.el.style.width = "100%";
    this.el.style.height = "100%";

    this.canvas = document.createElement("canvas") as HTMLCanvasElement;
    if (!this.canvas) {
      throw new Error("Could not create canvas. This care for annoying typescript. Almosrt never happen.");
    }
    this.canvas.width = window.innerWidth * window.devicePixelRatio;
    this.canvas.height = window.innerHeight * window.devicePixelRatio;
    this.canvas.style.display = "block";
    this.canvas.style.width = window.innerWidth + "px";
    this.canvas.style.height = window.innerHeight + "px";

    this.gl = this.canvas.getContext("webgl2") as WebGL2RenderingContext;
    if (!this.gl) {
      throw new Error("Unable to initialize WebGL. Your browser or machine may not support it.");
    }

    this.setting = setting;
    this.config = config;

    this.camera = new Camera(this);
    this.controller = new Controller(this);
    this.uiView = new UIView(this);

    this.onWindowResize = this.onWindowResize.bind(this);
    window.addEventListener("resize", this.onWindowResize);

    this.onVisibilityChange = this.onVisibilityChange.bind(this);
    document.addEventListener("visibilitychange", this.onVisibilityChange);

    this.controller.ignoreKeyEvent = true;

    this.el.appendChild(this.canvas);
    this.el.appendChild(this.uiView.el);
  }

  destroy() {
    window.removeEventListener("resize", this.onWindowResize);
    window.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.controller.destroy();
  }

  registerRenderer(renderer: Renderer) {
    this.renderers.push(renderer);
    this.rendererByClassName[renderer.constructor.name] = renderer;
  }

  appendModel(model: Model) {
    this.models.push(model);

    this.modelsByClassName[model.constructor.name] ||= [];
    this.modelsByClassName[model.constructor.name]?.push(model);

    if (model.tag) {
      this.modelsByTagName[model.tag] ||= [];
      this.modelsByTagName[model.tag]?.push(model);
    }
  }

  removeModel(model: Model) {
    this.models = this.models.filter((m) => m !== model);

    this.modelsByClassName[model.constructor.name] = (this.modelsByClassName[model.constructor.name] ?? []).filter((m) => m !== model);

    if (model.tag) {
      this.modelsByTagName[model.tag] = (this.modelsByTagName[model.tag] ?? []).filter((m) => m !== model);
    }
  }

  queryModels<T extends any>(targetClass: new (...args: any[]) => T): T[] {
    return (this.modelsByClassName[targetClass.name] ?? []) as T[];
  }

  queryModel<T extends any>(targetClass: new (...args: any[]) => T): T {
    return this.queryModels(targetClass)[0] as unknown as T;
  }

  queryModelsByTag<T extends any>(tagName: string): T[] {
    return (this.modelsByTagName[tagName] ?? []) as T[];
  }

  queryModelByTag<T extends any>(tagName: string): T {
    return this.queryModelsByTag(tagName)[0] as unknown as T;
  }

  queryRenderer<T extends any>(targetClass: new (...args: any[]) => T): T {
    return this.rendererByClassName[targetClass.name] as unknown as T;
  }

  run() {
    this._exit = false;

    this.controller.ignoreKeyEvent = false;

    const gl = this.gl;

    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const render = (timestamp: number) => {
      if (this._exit) {
        return;
      }

      this.dt = timestamp - this.now;
      this.now = timestamp;
      this.ct = performance.timeOrigin + this.now + this.timeOffset;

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

      this.requestID = requestAnimationFrame(render);
    }

    this.now = performance.now();
    this.ct = performance.timeOrigin + this.now + this.timeOffset;
    this.requestID = requestAnimationFrame(render);
  }

  exit() {
    const destroyRecursively = (m: Model) => {
      m.destroy();
      m.children.forEach((m) => destroyRecursively(m));
    };
    this.models.forEach((m) => destroyRecursively(m));

    this.models = [];
    this.modelsByClassName = {};
    this.modelsByTagName = {};

    this._exit = true;
    this.timeOffset = 0;

    this.camera.subject = null;
    this.controller.ignoreKeyEvent = true;

    cancelAnimationFrame(this.requestID);
  }

  clearViewport() {
    const gl = this.gl;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }

  onWindowResize() {
    this.canvas.width = window.innerWidth * window.devicePixelRatio;
    this.canvas.height = window.innerHeight * window.devicePixelRatio;
    this.canvas.style.width = window.innerWidth + "px";
    this.canvas.style.height = window.innerHeight + "px";
  }

  onVisibilityChange() {
    switch (document.visibilityState) {
    case "visible":
      setTimeout(() => {
        this.onWindowResize();
      }, 100);
      break;
    case "hidden":
      break;
    }
  }
}
