export function vertexFromGLTF(gltf: GLTFInfo, viewIndex: number) {
  const view = gltf.content.bufferViews[viewIndex];
  return Array.from(new Float32Array(gltf.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength)));
}

export function indexFromGLTF(gltf: GLTFInfo, viewIndex: number) {
  const view = gltf.content.bufferViews[viewIndex];
  return Array.from(new Uint16Array(gltf.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength)));
}
