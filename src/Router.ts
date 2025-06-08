import type { ViewController } from './ViewController';
import NotFound from './NotFound';

type Route = {
  pathname: string;
  controller: ViewController;
};

export default class Router {
  routeMap: Record<string, ViewController> = {};
  notFound: ViewController;

  constructor(routes: Route[]) {
    routes.forEach((r) => this.routeMap[r.pathname] = r.controller);
    this.notFound = new NotFound();
  }

  start() {
    let controller = this.routeMap[location.pathname] || this.notFound;
    controller.render();
    document.body.appendChild(controller.el);
  }
}
