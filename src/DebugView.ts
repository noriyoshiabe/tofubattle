class DebugView {
  el: HTMLElement;

  constructor() {
    this.el = document.createElement("div");
    this.el.style.position = "fixed";
    this.el.style.pointerEvents = "none";
    this.el.style.top = "0";
    this.el.style.left = "0";
    this.el.style.width = "100%";
    this.el.style.height = "100%";
    this.el.style.color = "rgba(255, 255, 255, 0.4)";
    this.el.style.fontFamily = "monospace";
    this.el.style.fontSize = "10px";
    this.el.style.webkitTextSizeAdjust = "none";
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

        if (window.innerHeight < this.el.scrollHeight) {
          this.el.firstChild?.remove();
        }
      });
    }
  }
}

export const debugView = new DebugView();
(window as any).debugView = debugView;
