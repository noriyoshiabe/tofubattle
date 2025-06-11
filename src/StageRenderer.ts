import Engine from './Engine';
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import Stage from "./Stage";

import type { BufferInfo, ProgramInfo } from './Renderer';
import vertShaderSrc from './StageRenderer.vert?raw';
import fragShaderSrc from './StageRenderer.frag?raw';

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

  static minX: number = -20;
  static maxX: number =  20;
  static minZ: number = -20;
  static maxZ: number =  20;

  tileCount: number;

  constructor(ge: Engine) {
    super(ge);

    this.programInfo = this.initShader({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    let lines = [];
    let colors = [];

    const cls = StageRenderer;

    for (let x = cls.minX; x <= cls.maxX; x++) {
      lines.push(x, 0, cls.minZ);
      lines.push(x, 0, cls.maxZ);
      colors.push(0.5, 0.5, 0.8, 1.0);
      colors.push(0.5, 0.5, 0.8, 1.0);
    }

    for (let z = cls.minZ; z <= cls.maxZ; z++) {
      lines.push(cls.minX, 0, z);
      lines.push(cls.maxX, 0, z);
      colors.push(0.5, 0.5, 0.8, 1.0);
      colors.push(0.5, 0.5, 0.8, 1.0);
    }

    this.bufferInfo = this.initBuffer<VertexAttr>({
      vertex: {
        position: lines,
        color: colors,
      },
      index: [...Array(lines.length / 3)].map((_, i) => i),
      instance: {},
    });
  }

  render(ge: Engine, models: Model[]) {
    const { gl, camera } = ge; 
    const stage = models[0] as Stage;

    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex.buffer);

    gl.enableVertexAttribArray(this.programInfo.attributes.position);
    gl.vertexAttribPointer(this.programInfo.attributes.position, 3, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.position);

    gl.enableVertexAttribArray(this.programInfo.attributes.color);
    gl.vertexAttribPointer(this.programInfo.attributes.color, 4, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.color);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, stage.modelMatrix);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index.buffer);
    gl.drawElements(gl.LINES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0);
  }
}
