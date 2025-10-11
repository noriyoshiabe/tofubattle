import type { ViewController } from "./ViewController";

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

export interface RouterObserver {
  onAfterTransit(prevURL: URL, currentURL: URL): void;
  onAfterReplace(prevURL: URL, currentURL: URL): void;
}

export default class Router {
  routes: Record<string, ViewController> = {};
  current: ViewController | null = null;
  next: ViewController | null = null;
  siteTitle: string;
  _observers: Array<RouterObserver> = [];

  constructor() {
    this.siteTitle = document.title;

    window.document.addEventListener("click", this.onClickLink.bind(this), false);
    window.addEventListener("popstate", this.onPopState.bind(this), false);
  }

  addObserver(ob: RouterObserver) {
    this._observers.push(ob);
  }

  removeObserver(ob: RouterObserver) {
    this._observers = this._observers.filter((o) => o !== ob);
  }

  async start() {
    const controller = this.routes[location.pathname] || this.routes["*"];
    if (!controller) {
      throw new Error("* is not defined in route map.");
    }

    try {
      await controller.viewWillAppear?.();

      document.body.appendChild(controller.el);
      const state: State = { href: location.href };
      window.history.replaceState(state, "", [location.pathname, location.search, location.hash].join(""));

      await controller.viewDidAppear?.();

      this.current = controller;
      this.setHTMLTitle();
    } catch (e: unknown) {
      this.onRouteError(e);
    }
  }

  async transit(href: string, opt: { pop?: boolean, redirect?: boolean } = {}) {
    const prevURL = new URL(location.pathname + location.search + location.hash, document.baseURI)
    const url = new URL(href, document.baseURI);

    const next = this.routes[url.pathname] || this.routes["*"];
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

      await this.current?.viewWillDisappear?.();
      await next.viewWillAppear?.();

      this.current && document.body.removeChild(this.current.el);
      document.body.appendChild(next.el);

      await this.current?.viewDidDisappear?.();
      await next.viewDidAppear?.();

      this.current = next;
      this.next = null;
      this.setHTMLTitle();

      if (!opt.pop) {
        window.scrollTo(0, 0);
      }
    } catch (e: unknown) {
      this.next = null;
      this.onRouteError(e);
    }

    this._observers.forEach((o) => o.onAfterTransit(prevURL, url));
  }

  replace(href: string) {
    const prevURL = new URL(location.pathname + location.search + location.hash, document.baseURI)
    const url = new URL(href, document.baseURI);

    const state: State = { href: url.href };
    window.history.replaceState(state, "", [url.pathname, url.search, url.hash].join(""));

    this._observers.forEach((o) => o.onAfterReplace(prevURL, url));
  }

  setHTMLTitle() {
    const title = [this.current?.title, this.siteTitle].filter(Boolean).join(" - ");
    if (title) {
      document.title = title;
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
        await this.transit(e.href, { redirect: true });
      })();
    } else {
      console.error(e);
    }
  }
}
