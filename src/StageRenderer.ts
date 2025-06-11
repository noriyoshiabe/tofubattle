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
  "instancePosition",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectionMatrix",
  "viewMatrix",
  "modelMatrix",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position" | "color";
type InstanceAttr = "position";

export default class StageRenderer extends GLRenderer {
  programInfo: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr, InstanceAttr>;

  static minX: number = -19.5;
  static maxX: number = 19.5;
  static minY: number = 0.5;
  static maxY: number = Infinity;
  static minZ: number = -19.5;
  static maxZ: number = 19.5;

  tileCount: number;

  constructor(ge: Engine) {
    super(ge);

    this.programInfo = this.initShader({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    let instancePositions = [];
    for (let x = StageRenderer.minX - 0.5; x <= StageRenderer.maxX - 0.5; x++) {
      for (let z = StageRenderer.minZ - 0.5; z <= StageRenderer.maxZ - 0.5; z++) {
        instancePositions.push(x, 0, z);
      }
    }
    this.tileCount = instancePositions.length / 3;

    this.bufferInfo = this.initBuffer<VertexAttr>({
      vertex: {
        position: [
          0.0, 0.0, 0.0,
          0.0, 0.0, 1.0,
          1.0, 0.0, 0.0,
          1.0, 0.0, 1.0,
        ],
        color: [
          0.5, 0.5, 0.8, 1.0,
          0.5, 0.5, 0.8, 1.0,
          0.5, 0.5, 0.8, 1.0,
          0.5, 0.5, 0.8, 1.0,
        ],
      },
      index: [
        0, 1, 3, 2,
      ],
      instance: {
        position: instancePositions,
      },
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

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instance.buffer);

    gl.enableVertexAttribArray(this.programInfo.attributes.instancePosition);
    gl.vertexAttribPointer(this.programInfo.attributes.instancePosition, 3, gl.FLOAT, false, 0, this.bufferInfo.instance.offset.position);
    gl.vertexAttribDivisor(this.programInfo.attributes.instancePosition, 1);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, stage.modelMatrix);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index.buffer);
    gl.drawElementsInstanced(gl.LINE_LOOP, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0, this.tileCount);
  }
}
