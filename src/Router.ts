import type { ViewController } from './ViewController';
import NotFound from './NotFound';
import { nullAs } from './Util';

type Route = {
  pathname: string;
  controller: ViewController;
};

export default class Router {
  routeMap: Record<string, ViewController> = {};
  notFound: ViewController;
  current = nullAs<ViewController>();

  constructor(routes: Route[]) {
    routes.forEach((r) => this.routeMap[r.pathname] = r.controller);

    this.notFound = new NotFound();

    window.document.addEventListener("click", this.onClickLink.bind(this), false);
    window.addEventListener("popstate", this.onPopState.bind(this), false);
  }

  start() {
    let controller = this.routeMap[location.pathname];
    if (!controller) {
      controller = this.notFound;
    }

    controller.viewWillAppear?.();

    document.body.appendChild(controller.el);
    window.history.pushState({href: location.href}, "", location.pathname + location.hash);

    controller.viewDidAppear?.();

    this.current = controller;
  }

  transit(href: string, opt: { pop: boolean } = { pop: false }) {
    const url = new URL(href);

    let next = this.routeMap[url.pathname];
    if (!next) {
      next = this.notFound;
    }

    if (!opt.pop) {
      window.history.pushState({href: url.href}, "", url.pathname + url.hash);
    }

    this.current.viewWillDisappear?.();
    next.viewWillAppear?.();

    document.body.removeChild(this.current.el);
    document.body.appendChild(next.el);

    this.current.viewDidDisappear?.();
    next.viewDidAppear?.();

    this.current = next;
  }

  onClickLink(e: MouseEvent) {
    if (e.defaultPrevented) {
      return;
    }

    if (!(e.target instanceof HTMLAnchorElement)) {
      return;
    }

    if (e.metaKey || e.ctrlKey || e.shiftKey) {
      return;
    }

    if (!e.target.href) {
      return;
    }

    if (new URL(document.baseURI).origin != new URL(e.target.href, document.baseURI).origin) {
      return;
    }

    if (e.target.getAttribute("target") == "_blank") {
      return;
    }

    e.preventDefault();
    this.transit(e.target.href);
  }

  onPopState(e: PopStateEvent) {
    if (e.state) {
      this.transit(e.state.href, { pop: true });
    }
  }
}
