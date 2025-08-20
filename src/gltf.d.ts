type GLTFAsset = {
  generator: string;
  version: string;
};

type GLTFScene = {
  name: string;
  nodes: number[];
};

type GLTFNode = {
  mesh: number;
  name: string;
};

type GLTFMesh = {
  name: string;
  primitives: {
    attributes: Record<string, number>;
    indices: number;
  }[];
};

type GLTFMaterial = {
  name: string;
  pbrMetallicRoughness: GLTFPBRMetallicRoughness;
}

type GLTFPBRMetallicRoughness = {
  baseColorFactor: [number, number, number, number];
  metallicFactor: number;
  roughnessFactor: number;
};

type GLTFAccessor = {
  bufferView: number;
  componentType: number;
  count: number;
  max?: [number, number, number];
  min?: [number, number, number];
  type: string;
};

type GLTFBufferView = {
  buffer: number;
  byteLength: number;
  byteOffset: number;
  target: number;
};

type GLTFBuffer = {
  byteLength: number;
  uri?: string;
};

type GLTFStructuredJSONContent = {
  asset: GLTFAsset;
  scene: number;
  scenes: GLTFScene[];
  nodes: GLTFNode[];
  meshes: GLTFMesh[];
  materials: GLTFMaterial[];
  accessors: GLTFAccessor[];
  bufferViews: GLTFBufferView[];
  buffers: GLTFBuffer[];
};

type GLTFInfo = {
  content: GLTFStructuredJSONContent;
  buffer: ArrayBuffer;
};

declare module "*.glb" {
  const value: GLTFInfo;
  export default value;
}
