import type { ViewControllerClass } from './ViewController';

type Route = {
  pathname: string;
  controllerClass: ViewControllerClass;
};

export default class Router {
  routeMap: Record<string, ViewControllerClass> = {};

  constructor(routes: Route[]) {
    routes.forEach((r) => this.routeMap[r.pathname] = r.controllerClass);
  }

  start() {
    const controllerClass = this.routeMap[location.pathname] || this.routeMap["*"];
    if (controllerClass) {
      const controller = new controllerClass();
      controller.render();
      document.body.appendChild(controller.el);
    }
  }
}
