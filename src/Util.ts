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
        const pair = definition.split(":");

        if (2 != pair.length) {
          throw new Error(`v-evt format is invalid. Must be "<eventName>:<attributeName>[,<eventName>:<attributeName>]". [${el.getAttribute("v-evt")}]`);
        }

        const [eventName, methodName] = pair;

        if (!view[methodName]) {
          throw new Error(`method [${methodName}] not exist view controller instance.`);
        }

        if (!(typeof view[methodName] === "function")) {
          throw new Error(`method [${methodName}] is not a function.`);
        }

        const passive = ["wheel", "mousewheel", "touchstart", "touchmove"].includes(eventName);

        el.addEventListener(eventName, view[methodName].bind(view), { passive });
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

export function randomBase62(length: number) {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
