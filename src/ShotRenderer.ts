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
type InstanceAttr = "instancePosition";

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
        instancePosition: new Array(MAX_BULLET * 3),
      },
      attributeLocation: {
        position: this.programInfo.attributes.position,
        color: this.programInfo.attributes.color,
        instancePosition: this.programInfo.attributes.instancePosition,
      },
      attributeSize: {
        position: 3,
        color: 4,
        instancePosition: 3,
      },
    });
  }

  render(ge: Engine, models: Model[]) {
    const { gl, camera } = ge; 
    const shot = models[0] as Shot;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instance.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(shot.bullets.slice(0, MAX_BULLET).map((b) => [...b.position]).flat()));

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);

    gl.bindVertexArray(this.bufferInfo.vertexArray);
    gl.drawElementsInstanced(gl.POINTS, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0, Math.min(shot.bullets.length, MAX_BULLET));
    gl.bindVertexArray(null);
  }
}
