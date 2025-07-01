import Engine from "./Engine";
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import SpaceStage, { Bounds } from "./SpaceStage";

import type { BufferInfo, ProgramInfo } from "./Renderer";
import vertShaderSrc from "./SpaceStage.vert?raw";
import fragShaderSrc from "./SpaceStage.frag?raw";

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

export default class SpaceStageRenderer extends GLRenderer {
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

    let lines = [];

    for (let x = Bounds.minX; x <= Bounds.maxX; x++) {
      lines.push(x, 0, Bounds.minZ);
      lines.push(x, 0, Bounds.maxZ);
    }

    for (let z = Bounds.minZ; z <= Bounds.maxZ; z++) {
      lines.push(Bounds.minX, 0, z);
      lines.push(Bounds.maxX, 0, z);
    }

    this.bufferInfo = this.initBuffer<VertexAttr>({
      vertex: {
        position: lines,
      },
      index: [...Array(lines.length / 3)].map((_, i) => i),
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
    const stage = models[0] as SpaceStage;

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, stage.modelMatrix);

    gl.bindVertexArray(this.bufferInfo.vertexArray);
    gl.drawElements(gl.LINES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }
}
