import type { ViewController } from "./ViewController";

type Route = {
  pathname: string;
  controller: ViewController;
};

export type State = {
  href: string;
};

export class RedirectError extends Error {
  href: string;
  constructor(href: string) {
    super("redirect to " + href);
    this.href = href;
  }
}

export default class Router {
  routeMap: Record<string, ViewController> = {};
  current: ViewController | null = null;
  next: ViewController | null = null;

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

    try {
      await controller.viewWillAppear?.(this);

      document.body.appendChild(controller.el);
      const state: State = { href: location.href };
      window.history.replaceState(state, "", [location.pathname, location.search, location.hash].join(""));

      await controller.viewDidAppear?.(this);

      this.current = controller;
    } catch (e: unknown) {
      this.onRouteError(e);
    }
  }

  async transit(href: string, opt: { pop?: boolean, redirect?: boolean } = {}) {
    const url = new URL(href);

    const next = this.routeMap[url.pathname] || this.routeMap["*"];
    if (!next) {
      throw new Error("* is not defined in route map.");
    }

    try {
      const state: State = { href: url.href };

      if (!opt.pop) {
        if (opt.redirect) {
          window.history.replaceState(state, "", [url.pathname, url.search, url.hash].join(""));
        } else {
          window.history.pushState(state, "", [url.pathname, url.search, url.hash].join(""));
        }
      }

      this.next = next;

      await this.current?.viewWillDisappear?.(this);
      await next.viewWillAppear?.(this);

      this.current && document.body.removeChild(this.current.el);
      document.body.appendChild(next.el);

      await this.current?.viewDidDisappear?.(this);
      await next.viewDidAppear?.(this);

      this.current = next;
      this.next = null;
    } catch (e: unknown) {
      this.next = null;
      this.onRouteError(e);
    }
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

  onRouteError(e: unknown) {
    if (e instanceof RedirectError) {
      (async () => {
        await this.transit(location.origin + e.href, { redirect: true });
      })();
    } else {
      console.error(e);
    }
  }
}
