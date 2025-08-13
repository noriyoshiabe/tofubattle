import "./DebugLog.scss";

const overlay = (() => {
  if (import.meta.env.VITE_DEBUG_VIEW) {
    const overlay = document.createElement("div");
    overlay.className = "DebugLog";
    document.body.appendChild(overlay);
    return overlay;
  } else {
    return null as unknown as HTMLElement;
  }
})();

export const __debug = (() => {
  if (import.meta.env.VITE_DEBUG_VIEW) {
    return (content: unknown) => {
      setTimeout(() => {
        var node = document.createElement("div");
        node.appendChild(document.createTextNode(content as string));
        overlay.appendChild(node);

        while (overlay.clientHeight < overlay.scrollHeight) {
          overlay.firstChild?.remove();
        }
      });
    };
  } else {
    return (_: unknown) => {};
  }
})();

export const __clearDebug = (() => {
  if (import.meta.env.VITE_DEBUG_VIEW) {
    return () => overlay.replaceChildren();
  } else {
    return () => {};
  }
})();

if (import.meta.env.VITE_DEBUG_VIEW) {
  (window as any).__debug = __debug;
  (window as any).__clearDebug = __clearDebug;
}
