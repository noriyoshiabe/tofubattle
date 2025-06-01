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
