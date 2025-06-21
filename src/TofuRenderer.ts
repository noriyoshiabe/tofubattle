import { Matrix4 } from "./Matrix";
import Engine from './Engine';
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import { concatBuffers } from "./Util";

import type { BufferInfo, ProgramInfo } from './Renderer';
import vertShaderSrc from './Tofu.vert?raw';
import fragShaderSrc from './Tofu.frag?raw';

import Tofu, { State2Number } from "./Tofu";

const Attributes = [
  "position",
  "color",
  "normal",
  "modelMatrix",
  "state",
  "damage",
  "alpha",
  "hue",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectViewMatrix",
  "normalMatrix",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position" | "normal" | "color";
type InstanceAttr = "modelMatrix" | "state" | "damage" | "alpha" | "hue";

export default class TofuRenderer extends GLRenderer {
  normalMatrix: Matrix4;
  programInfo: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr, InstanceAttr>;

  constructor(ge: Engine) {
    super(ge);

    this.normalMatrix = new Matrix4();
    this.normalMatrix.translate([5, 1, -5]);
    this.normalMatrix.rotate(10, [0, 1, 0]);

    this.programInfo = this.initShader({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.bufferInfo = this.initBuffer<VertexAttr, InstanceAttr>({
      vertex: {
        position: [
          -0.5, -0.5,  0.5,  0.5, -0.5,  0.5,  0.5,  0.5,  0.5, -0.5,  0.5,  0.5,
          -0.5, -0.5, -0.5, -0.5,  0.5, -0.5,  0.5,  0.5, -0.5,  0.5, -0.5, -0.5,
          -0.5,  0.5, -0.5, -0.5,  0.5,  0.5,  0.5,  0.5,  0.5,  0.5,  0.5, -0.5,
          -0.5, -0.5, -0.5,  0.5, -0.5, -0.5,  0.5, -0.5,  0.5, -0.5, -0.5,  0.5,
          0.5, -0.5, -0.5,  0.5,  0.5, -0.5,  0.5,  0.5,  0.5,  0.5, -0.5,  0.5,
          -0.5, -0.5, -0.5, -0.5, -0.5,  0.5, -0.5,  0.5,  0.5, -0.5,  0.5, -0.5
        ],
        normal: [
          0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0,
          0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0,
          0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0,
          0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0,
          1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0,
          -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0,
        ],
        color: new Array(24 * 4).fill(1.0),
      },
      index: [
        0, 1, 2, 0, 2, 3,
        4, 5, 6, 4, 6, 7,
        8, 9, 10, 8, 10, 11,
        12, 13, 14, 12, 14, 15,
        16, 17, 18, 16, 18, 19,
        20, 21, 22, 20, 22, 23,
      ],
      instance: {
        modelMatrix: new Array(10 * 4 * 16).fill(0),
        state: new Array(10 * 2).fill(0),
        damage: new Array(10 * 2).fill(0),
        alpha: new Array(10 * 4).fill(0),
        hue: new Array(10 * 2).fill(0),
      },
    });
  }

  render(ge: Engine, models: Model[]) {
    const { gl, camera } = ge; 
    const tofus = models as Tofu[];

    const modelMatrix = concatBuffers(...tofus.map((t) => t.modelMatrix.buffer));
    const state = new Float32Array(tofus.map((t) => State2Number[t.state]));
    const damage = new Float32Array(tofus.map((t) => t.damage));
    const alpha = new Float32Array(tofus.map((t) => t.alpha));
    const hue = new Float32Array(tofus.map((t) => t.hue));

    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex.buffer);

    gl.enableVertexAttribArray(this.programInfo.attributes.position);
    gl.vertexAttribPointer(this.programInfo.attributes.position, 3, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.position);
    gl.vertexAttribDivisor(this.programInfo.attributes.position, 0);

    gl.enableVertexAttribArray(this.programInfo.attributes.normal);
    gl.vertexAttribPointer(this.programInfo.attributes.normal, 3, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.normal);
    gl.vertexAttribDivisor(this.programInfo.attributes.normal, 0);

    gl.enableVertexAttribArray(this.programInfo.attributes.color);
    gl.vertexAttribPointer(this.programInfo.attributes.color, 4, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.color);
    gl.vertexAttribDivisor(this.programInfo.attributes.color, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instance.buffer);

    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.modelMatrix, modelMatrix);
    for (let i = 0; i < 4; ++i) {
      gl.enableVertexAttribArray(this.programInfo.attributes.modelMatrix + i);
      gl.vertexAttribPointer(this.programInfo.attributes.modelMatrix + i, 4, gl.FLOAT, false, 64, this.bufferInfo.instance.offset.modelMatrix + i * 16);
      gl.vertexAttribDivisor(this.programInfo.attributes.modelMatrix + i, 1);
    }

    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.state, state);
    gl.enableVertexAttribArray(this.programInfo.attributes.state);
    gl.vertexAttribPointer(this.programInfo.attributes.state, 1, gl.FLOAT, false, 0, this.bufferInfo.instance.offset.state);
    gl.vertexAttribDivisor(this.programInfo.attributes.state, 1);

    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.damage, damage);
    gl.enableVertexAttribArray(this.programInfo.attributes.damage);
    gl.vertexAttribPointer(this.programInfo.attributes.damage, 1, gl.FLOAT, false, 0, this.bufferInfo.instance.offset.damage);
    gl.vertexAttribDivisor(this.programInfo.attributes.damage, 1);

    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.alpha, alpha);
    gl.enableVertexAttribArray(this.programInfo.attributes.alpha);
    gl.vertexAttribPointer(this.programInfo.attributes.alpha, 1, gl.FLOAT, false, 0, this.bufferInfo.instance.offset.alpha);
    gl.vertexAttribDivisor(this.programInfo.attributes.alpha, 1);

    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.hue, hue);
    gl.enableVertexAttribArray(this.programInfo.attributes.hue);
    gl.vertexAttribPointer(this.programInfo.attributes.hue, 1, gl.FLOAT, false, 0, this.bufferInfo.instance.offset.hue);
    gl.vertexAttribDivisor(this.programInfo.attributes.hue, 1);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.normalMatrix, false, this.normalMatrix);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index.buffer);
    gl.drawElementsInstanced(gl.TRIANGLES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0, tofus.length);
  }
}
