import type { ViewController } from "./ViewController";
import { nullAs } from "./Util";

type Route = {
  pathname: string;
  controller: ViewController;
};

export type State = {
  href: string;
};

export default class Router {
  routeMap: Record<string, ViewController> = {};
  current = nullAs<ViewController>();

  constructor(routes: Route[]) {
    routes.forEach((r) => this.routeMap[r.pathname] = r.controller);

    window.document.addEventListener("click", this.onClickLink.bind(this), false);
    window.addEventListener("popstate", this.onPopState.bind(this), false);
  }

  async start() {
    const controller = this.routeMap[location.pathname] || this.routeMap["*"];
    if (!controller) {
      throw new Error("* is not defined in route map.");
    }

    await controller.viewWillAppear?.();

    document.body.appendChild(controller.el);
    const state: State = { href: location.href };
    window.history.pushState(state, "", location.pathname + location.hash);

    await controller.viewDidAppear?.();

    this.current = controller;
  }

  async transit(href: string, opt: { pop: boolean } = { pop: false }) {
    const url = new URL(href);

    const next = this.routeMap[location.pathname] || this.routeMap["*"];
    if (!next) {
      throw new Error("* is not defined in route map.");
    }

    if (!opt.pop) {
      const state: State = { href: url.href };
      window.history.pushState(state, "", url.pathname + url.hash);
    }

    await this.current.viewWillDisappear?.();
    await next.viewWillAppear?.();

    document.body.removeChild(this.current.el);
    document.body.appendChild(next.el);

    await this.current.viewDidDisappear?.();
    await next.viewDidAppear?.();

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

    (async () => {
      await this.transit((e.target as HTMLAnchorElement).href);
    })();
  }

  onPopState(e: PopStateEvent) {
    if (e.state) {
      (async () => {
        await this.transit((e.state as State).href, { pop: true });
      })();
    }
  }
}
