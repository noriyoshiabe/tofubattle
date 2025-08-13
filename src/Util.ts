export function loadShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error("An error occurred on gl.createShader().");
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(`An error occurred compiling the shaders: ${gl.getShaderInfoLog(shader)}`);
  }

  return shader;
}

export function concatBuffers(...buffers: ArrayBuffer[]) {
  const length = buffers.reduce((l: number, b: ArrayBuffer) => l + b.byteLength, 0);
  const tmp = new Uint8Array(length);
  let offset = 0;
  for (let b of buffers) {
    tmp.set(new Uint8Array(b), offset);
    offset += b.byteLength;
  }
  return tmp.buffer;
};

export function elementFromHTML<T>(html: string): T {
  let element = document.createElement("div");
  element.innerHTML = html;
  if (1 == element.children.length) {
    let firstChild = element.children[0];
    element.removeChild(firstChild);
    return firstChild as T;
  } else {
    return element as T;
  }
}

export function nullAs<T>(): T {
  return null as unknown as T;
}

export function bindAttributes(view: any, el: HTMLElement) {
  const bindedProperties = new Set<string>();

  const bindProperty = (el: Element) => {
    if (el.hasAttribute("v-prop")) {
      let propertyName = el.getAttribute("v-prop")!;

      if (bindedProperties.has(propertyName)) {
        throw new Error(`v-prop [${propertyName}] conflicts.`);
      }

      if (!view.hasOwnProperty(propertyName)) {
        throw new Error(`property [${propertyName}] not exist view controller instance.`);
      }

      view[propertyName] = el;
      bindedProperties.add(propertyName);
    }
  }

  const bindListenr = (el: Element) => {
    if (el.hasAttribute("v-evt")) {
      const definitions = el.getAttribute("v-evt")!.split(",");

      for (const definition of  definitions) {
        const [event, methodName] = definition.split(":");
        const [eventName, ...eventModifiers] = event.split(".");

        if (!eventName) {
          throw new Error(`v-evt format is invalid. Must be "<eventName>[.<modifier>[.<modifier>]][:<attributeName>][,<eventName>[.<modifier>[.<modifier>]][:<attributeName>]]". [${el.getAttribute("v-evt")}]`);
          throw new Error(`method [${methodName}] not exist view controller instance.`);
          continue;
        }

        for (let modifier of eventModifiers)  {
          const validModifies = ["prevent", "stop", "passive", "self"];
          if (!validModifies.includes(modifier)) {
            throw new Error(`[${modifier}] is not valid. Valid event modifier name is one of [${validModifies.join(", ")}].`);
          }
        }

        if (methodName && !view[methodName]) {
          throw new Error(`method [${methodName}] not exist view controller instance.`);
        }

        if (methodName && !(typeof view[methodName] === "function")) {
          throw new Error(`method [${methodName}] is not a function.`);
        }

        const prevent = eventModifiers.includes("prevent");
        const stop = eventModifiers.includes("stop");
        const passive = eventModifiers.includes("passive");
        const self = eventModifiers.includes("self");

        el.addEventListener(eventName, (e: Event) => {
          if (!self || e.target === el) {
            if (prevent) {
              e.preventDefault();
            }

            if (stop) {
              e.stopPropagation();
            }

            if (methodName) {
              return view[methodName](e);
            }
          }
        }, { passive });
      }
    }
  }

  const bindRecursive = (el: Element) => {
    bindProperty(el);
    bindListenr(el);

    for (let i = 0; i < el.children.length; ++i) {
      let child = el.children[i];
      bindRecursive(child);
    }
  }

  bindRecursive(el);
}

let _isMobile: boolean | null = null;
export function isMobile() {
  if (_isMobile != null) {
    return _isMobile;
  }

  const toMatch = [
    /Android/i,
    /webOS/i,
    /iPhone/i,
    /iPad/i,
    /iPod/i,
    /BlackBerry/i,
    /Windows Phone/i
  ];

  _isMobile = toMatch.some((toMatchItem) => navigator.userAgent.match(toMatchItem));
  return _isMobile;
}

export function isPC() {
  return !isMobile();
}

let _isIOS: boolean | null = null;
export function isIOS() {
  if (_isIOS != null) {
    return _isIOS;
  }

  const toMatch = [
    /iPhone/i,
    /iPad/i,
    /iPod/i,
  ];

  _isIOS = toMatch.some((toMatchItem) => navigator.userAgent.match(toMatchItem));
  return _isIOS;
}

export function debounce(callback: (...args: any[]) => void, delay: number) {
  let timer: number | null = null;
  return function(...args: any[]) {
    if (timer) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      callback(...args);
    }, delay);
  }
}

export function randomBase36(length: number) {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function randomBase62(length: number) {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function randomInt(max: number) {
  return Math.floor(Math.random() * (max + 1));
}

export function sample<T>(array: T[]): T | undefined {
  return array[Math.floor(Math.random() * array.length)];
}

export function suppressMagnifierPopup(el: HTMLElement) {
  el.addEventListener("touchend", (e: Event) => {
    if (isIOS()) {
      // Suppress display selection magnifier popup on iOS mobile Safari.
      if (!(e.target instanceof HTMLAnchorElement) &&
          !(e.target instanceof HTMLInputElement) &&
          !(e.target instanceof HTMLLabelElement)) {
        e.preventDefault();
      }
    }
  });
}

export function shuffle<T>(array: T[]): T[] {
  return array.sort(() => Math.random() - 0.5);
}

export function canUseHttpsFuture() {
  return location.protocol == "https:" || location.hostname == "localhost";
}

export function errorReporting(options: { url: string; } = { url: "" }) {
  if (!options.url) {
    throw new Error("Options for errorReport() requires url attribute.");
  }

  window.addEventListener("unhandledrejection", (e: PromiseRejectionEvent) => window.reportError(e.reason));

  window.addEventListener("error", (e: ErrorEvent) => {
    fetch(options.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: e.message,
        stack: e.error.stack || `${e.filename}:${e.lineno}:${e.colno}`,
      }),
    });
  });
}
