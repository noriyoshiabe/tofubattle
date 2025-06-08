import type { ViewController } from './ViewController';

type Route = {
  pathname: string;
  controller: ViewController;
};

export default class Router {
  routeMap: Record<string, ViewController> = {};

  constructor(routes: Route[]) {
    routes.forEach((r) => this.routeMap[r.pathname] = r.controller);
  }

  start() {
    let controller = this.routeMap[location.pathname] || this.routeMap["*"];
    if (controller) {
      controller.render();
      document.body.appendChild(controller.el);
    }
  }
}
