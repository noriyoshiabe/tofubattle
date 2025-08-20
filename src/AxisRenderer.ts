import Engine from "./Engine";
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import Axis from "./Axis";

import type { BufferInfo, ProgramInfo } from "./Renderer";
import vertShaderSrc from "./Axis.vert?raw";
import fragShaderSrc from "./Axis.frag?raw";

const Attributes = [
  "position",
  "color",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectViewMatrix",
  "modelMatrix",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position" | "color";

export default class StageRenderer extends GLRenderer {
  programInfo: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr>;
  bufferInfoLiftXZ: BufferInfo<VertexAttr>;

  constructor(ge: Engine) {
    super(ge);

    const position = [
      0.0, 0.01, 0.0,
      7.0, 0.01, 0.0,

      0.0, 0.0, 0.0,
      0.0, 7.0, 0.0,

      0.0, 0.01, 0.0,
      0.0, 0.01, 7.0,
    ];

    const positionLiftXZ = [
      0.0, 0.01, 0.0,
      7.0, 0.61, 0.0,

      0.0, 0.0, 0.0,
      0.0, 7.0, 0.0,

      0.0, 0.01, 0.0,
      0.0, 0.61, 7.0,
    ];

    const color = [
      1.0, 0.0, 0.0, 1.0,
      1.0, 0.0, 0.0, 1.0,

      0.0, 1.0, 0.0, 1.0,
      0.0, 1.0, 0.0, 1.0,

      0.0, 0.0, 1.0, 1.0,
      0.0, 0.0, 1.0, 1.0,
    ];

    const index = [
      0, 1,
      2, 3,
      4, 5,
    ];

    this.programInfo = this.initShader({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.bufferInfo = this.initBuffer<VertexAttr>({
      vertex: {
        position,
        color,
      },
      index,
      instance: {},
      attributeLocation: {
        position: this.programInfo.attributes.position,
        color: this.programInfo.attributes.color,
      },
      attributeSize: {
        position: 3,
        color: 4,
      },
    });

    this.bufferInfoLiftXZ = this.initBuffer<VertexAttr>({
      vertex: {
        position: positionLiftXZ,
        color,
      },
      index,
      instance: {},
      attributeLocation: {
        position: this.programInfo.attributes.position,
        color: this.programInfo.attributes.color,
      },
      attributeSize: {
        position: 3,
        color: 4,
      },
    });
  }

  render(ge: Engine, models: Model[]) {
    if (!models[0]) return;

    const { gl, camera } = ge; 
    const axis = models[0] as Axis;

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, axis.modelMatrix);

    if (axis.liftXZ) {
      gl.bindVertexArray(this.bufferInfoLiftXZ.vertexArray);
      gl.drawElements(gl.LINES, this.bufferInfoLiftXZ.index.count, gl.UNSIGNED_SHORT, 0);
    } else {
      gl.bindVertexArray(this.bufferInfo.vertexArray);
      gl.drawElements(gl.LINES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0);
    }

    gl.bindVertexArray(null);
  }
}
