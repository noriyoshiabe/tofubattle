import Engine from './Engine';
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import Axis from "./Axis";

import type { BufferInfo, ProgramInfo } from './Renderer';
import vertShaderSrc from './AxisRenderer.vert?raw';
import fragShaderSrc from './AxisRenderer.frag?raw';

const Attributes = [
  "position",
  "color",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectionMatrix",
  "viewMatrix",
  "modelMatrix",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position" | "color";

export default class StageRenderer extends GLRenderer {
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

    this.bufferInfo = this.initBuffer<VertexAttr>({
      vertex: {
        position: [
          0.0, 0.01, 0.0,
          7.0, 0.01, 0.0,

          0.0, 0.0, 0.0,
          0.0, 7.0, 0.0,

          0.0, 0.01, 0.0,
          0.0, 0.01, 7.0,
        ],
        color: [
          1.0, 0.0, 0.0, 1.0,
          1.0, 0.0, 0.0, 1.0,

          0.0, 1.0, 0.0, 1.0,
          0.0, 1.0, 0.0, 1.0,

          0.0, 0.0, 1.0, 1.0,
          0.0, 0.0, 1.0, 1.0,
        ],
      },
      index: [
        0, 1,
        2, 3,
        4, 5,
      ],
      instance: {},
    });
  }

  render(ge: Engine, models: Model[]) {
    const { gl, camera } = ge; 
    const axis = models[0] as Axis;

    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex.buffer);

    gl.enableVertexAttribArray(this.programInfo.attributes.position);
    gl.vertexAttribPointer(this.programInfo.attributes.position, 3, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.position);

    gl.enableVertexAttribArray(this.programInfo.attributes.color);
    gl.vertexAttribPointer(this.programInfo.attributes.color, 4, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.color);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, axis.modelMatrix);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index.buffer);
    gl.drawElements(gl.LINES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0);
  }
}
