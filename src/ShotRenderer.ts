import Engine from './Engine';
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import Shot from "./Shot";

import type { BufferInfo, ProgramInfo } from './Renderer';
import vertShaderSrc from './Shot.vert?raw';
import fragShaderSrc from './Shot.frag?raw';

const Attributes = [
  "position",
  "color",
  "instancePosition",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectViewMatrix",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position" | "color";
type InstanceAttr = "position";

const MAX_BULLET = 2048;

export default class ShotRenderer extends GLRenderer {
  programInfo: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr, InstanceAttr>;

  constructor(ge: Engine) {
    super(ge);

    this.programInfo = this.initShader<Attribute, Uniform>({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.bufferInfo = this.initBuffer<VertexAttr, InstanceAttr>({
      vertex: {
        position: [
          0.0, 0.0, 0.0,
        ],
        color: [
          1.0, 1.0, 0.0, 1.0,
        ],
      },
      index: [
        0
      ],
      instance: {
        position: new Array(MAX_BULLET * 3),
      }
    });
  }

  render(ge: Engine, models: Model[]) {
    const { gl, camera } = ge; 
    const shot = models[0] as Shot;

    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex.buffer);

    gl.enableVertexAttribArray(this.programInfo.attributes.position);
    gl.vertexAttribPointer(this.programInfo.attributes.position, 3, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.position);
    gl.vertexAttribDivisor(this.programInfo.attributes.position, 0);

    gl.enableVertexAttribArray(this.programInfo.attributes.color);
    gl.vertexAttribPointer(this.programInfo.attributes.color, 4, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.color);
    gl.vertexAttribDivisor(this.programInfo.attributes.color, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instance.buffer);

    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(shot.bullets.slice(0, MAX_BULLET).map((b) => [...b.position]).flat()));
    gl.enableVertexAttribArray(this.programInfo.attributes.instancePosition);
    gl.vertexAttribPointer(this.programInfo.attributes.instancePosition, 3, gl.FLOAT, false, 0, this.bufferInfo.instance.offset.position);
    gl.vertexAttribDivisor(this.programInfo.attributes.instancePosition, 1);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index.buffer);
    gl.drawElementsInstanced(gl.POINTS, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0, Math.min(shot.bullets.length, MAX_BULLET));
  }
}
