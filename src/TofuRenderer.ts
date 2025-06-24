import { Matrix4, Vector3 } from "./Matrix";
import Engine from './Engine';
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import { AbilityType } from "./Ability";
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
      attributeLocation: {
        position: this.programInfo.attributes.position,
        normal: this.programInfo.attributes.normal,
        color: this.programInfo.attributes.color,
        modelMatrix: this.programInfo.attributes.modelMatrix,
        state: this.programInfo.attributes.state,
        damage: this.programInfo.attributes.damage,
        alpha: this.programInfo.attributes.alpha,
        hue: this.programInfo.attributes.hue,
      },
      attributeSize: {
        position: 3,
        normal: 3,
        color: 4,
        modelMatrix: 16,
        state: 1,
        damage: 1,
        alpha: 1,
        hue: 1,
      }
    });
  }

  render(ge: Engine, models: Model[]) {
    const { gl, camera } = ge; 
    const tofus = models as Tofu[];

    const modelMatrix = concatBuffers(...tofus.map((t) => this.modelMatrixForAbility(t).buffer));
    const state = new Float32Array(tofus.map((t) => State2Number[t.state]));
    const damage = new Float32Array(tofus.map((t) => t.damage));
    const alpha = new Float32Array(tofus.map((t) => t.alpha));
    const hue = new Float32Array(tofus.map((t) => t.hue));

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instance.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.modelMatrix, modelMatrix);
    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.state, state);
    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.damage, damage);
    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.alpha, alpha);
    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.hue, hue);

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.normalMatrix, false, this.normalMatrix);

    gl.bindVertexArray(this.bufferInfo.vertexArray);
    gl.drawElementsInstanced(gl.TRIANGLES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0, tofus.length);
    gl.bindVertexArray(null);
  }

  modelMatrixForAbility(tofu: Tofu) {
    if (tofu.ability.type == AbilityType.Shield && 0 < tofu.ability.boundY) {
      let t = new Vector3(0, tofu.ability.boundY, 0);
      return tofu.worldMatrix.clone().translate(t);
    } else {
      return tofu.worldMatrix;
    }
  }
}
