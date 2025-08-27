import Engine from "./Engine";
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import { concatBuffers } from "./Util";

import type { BufferInfo, ProgramInfo } from "./Renderer";
import vertShaderSrc from "./Fire.vert?raw";
import fragShaderSrc from "./Fire.frag?raw";

const Attributes = [
  "position",
  "modelMatrix",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectViewMatrix",
  "time",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position";
type InstanceAttr = "modelMatrix";

export default class FireRenderer extends GLRenderer {
  programInfo: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr>;

  constructor(ge: Engine) {
    super(ge);

    this.programInfo = this.initShader({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.bufferInfo = this.initBuffer<VertexAttr, InstanceAttr>({
      vertex: {
        position: [
           1,  1, 0,
           1, -1, 0,
          -1, -1, 0,
          -1,  1, 0,
        ],
      },
      index: [
        0, 1, 2, 0, 2, 3,
      ],
      instance: {
        modelMatrix: new Array(10 * 4 * 16).fill(0),
      },
      attributeLocation: {
        position: this.programInfo.attributes.position,
        modelMatrix: this.programInfo.attributes.modelMatrix,
      },
      attributeSize: {
        position: 3,
        modelMatrix: 16,
      },
    });
  }

  render(ge: Engine, models: Model[]) {
    const { gl, camera } = ge; 

    const modelMatrix = concatBuffers(...models.map((m) => m.modelMatrix.buffer));

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instance.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.modelMatrix, modelMatrix);

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniform1f(this.programInfo.uniforms.time, (ge.now % (1000 * 60)) / 1000.0);

    gl.bindVertexArray(this.bufferInfo.vertexArray);
    gl.drawElementsInstanced(gl.TRIANGLES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0, models.length);
    gl.bindVertexArray(null);
  }
}

