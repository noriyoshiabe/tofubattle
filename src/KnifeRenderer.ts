import Engine from "./Engine";
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import Knife, { gltf } from "./Knife";

import type { BufferInfo, ProgramInfo } from "./Renderer";
import vertShaderSrc from "./Knife.vert?raw";
import fragShaderSrc from "./Knife.frag?raw";
import { vertexFromGLTF, indexFromGLTF } from "./GLTFHelper";

const Attributes = [
  "position",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectViewMatrix",
  "modelMatrix",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position";

export default class KnifeRenderer extends GLRenderer {
  programInfo: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr>;

  constructor(ge: Engine) {
    super(ge);

    const position = vertexFromGLTF(gltf, 0);
    const index = indexFromGLTF(gltf, 1);

    this.programInfo = this.initShader({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.bufferInfo = this.initBuffer<VertexAttr>({
      vertex: {
        position,
      },
      index,
      instance: {},
      attributeLocation: {
        position: this.programInfo.attributes.position,
      },
      attributeSize: {
        position: 3,
      },
    });
  }

  render(ge: Engine, models: Model[]) {
    if (!models[0]) return;

    const { gl, camera } = ge; 
    const knife = models[0] as Knife;

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, knife.modelMatrix);

    gl.bindVertexArray(this.bufferInfo.vertexArray);
    gl.drawElements(gl.TRIANGLES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }
}
