export function vertexFromGLTF(gltf: GLTFInfo, viewIndex: number) {
  const view = gltf.content.bufferViews[viewIndex];
  return new Float32Array(gltf.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength));
}

export function indexFromGLTF(gltf: GLTFInfo, viewIndex: number) {
  const view = gltf.content.bufferViews[viewIndex];
  return new Uint16Array(gltf.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength));
}
