import Engine from "./Engine";
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import CircleStage, { Bounds } from "./CircleStage";
import { createCirclePath } from "./Path";

import type { BufferInfo, ProgramInfo } from "./Renderer";
import vertShaderSrc from "./CircleStage.vert?raw";
import fragShaderSrc from "./CircleStage.frag?raw";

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

export default class CircleStageRenderer extends GLRenderer {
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

    let vertices = [];
    let indices = [];

    for (let r = Bounds.radius; 1 <= r; r--) {
      const path = createCirclePath({ radius: r, segments: Bounds.segments, y: 0 });
      vertices.push(path.points.map((p) => Array.from(p)));
      indices.push([...Array(Bounds.segments)].map((_, i) => {
        const i1 = i;
        const i2 = i == Bounds.segments - 1 ? 0 : i + 1;
        const offset = Bounds.segments * (r - 1);
        return [
          i1 + offset,
          i2 + offset,
        ];
      }));
    }

    vertices = vertices.flat(2);
    let indexCenter = vertices.length / 3;

    vertices.push(0, 0, 0);
    for (let i = 0; i < Bounds.segments; i++) {
      indices.push([i, indexCenter]);
    }

    this.bufferInfo = this.initBuffer<VertexAttr>({
      vertex: {
        position: vertices,
      },
      index: indices.flat(2),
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
    const stage = models[0] as CircleStage;

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, stage.modelMatrix);

    gl.bindVertexArray(this.bufferInfo.vertexArray);
    gl.drawElements(gl.LINES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }
}
