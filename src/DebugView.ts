import "./DebugView.scss";

class DebugView {
  el: HTMLElement;

  constructor() {
    this.el = document.createElement("div");
    this.el.className = "DebugView";
  }

  clear() {
    if (import.meta.env.VITE_DEBUG_VIEW) {
      setTimeout(() => {
        this.el.replaceChildren();
      });
    }
  }

  log(content: unknown) {
    if (import.meta.env.VITE_DEBUG_VIEW) {
      setTimeout(() => {
        var node = document.createElement("div");
        node.appendChild(document.createTextNode(content as string));
        this.el.appendChild(node);

        if (this.el.clientHeight < this.el.scrollHeight) {
          this.el.firstChild?.remove();
        }
      });
    }
  }
}

export const debugView = new DebugView();
(window as any).debugView = debugView;
