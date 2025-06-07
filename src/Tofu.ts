import { Vector3, Matrix4 } from "./Matrix";
import vertShaderSrc from './Tofu.vert?raw';
import fragShaderSrc from './Tofu.frag?raw';
import Engine from './Engine';
import Model from './Model';
import type { BufferInfo, ProgramInfo } from './Model';
import { SphereCollider } from './Collider';
import InfoTip from './InfoTip';
import DamageDisplay from './DamageDisplay';

const Attributes = [
  "vertexPosition",
  "vertexNormal",
  "vertexColor",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectionMatrix",
  "viewMatrix",
  "modelMatrix",
  "normalMatrix",
  "state",
  "damage",
  "alpha",
  "hue",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position" | "normal" | "color";

type State = "alive" | "damage" | "dying" | "dead";
export const State2Number: Record<State, number> = {
  "alive": 0,
  "damage": 1,
  "dying": 2,
  "dead": 3,
};
export const Number2State: Record<string, State> = {
  "0": "alive",
  "1": "damage",
  "2": "dying",
  "3": "dead",
};

export const LIFE_MAX = 100;

let programInfo: ProgramInfo<Attribute, Uniform> | null = null;
let bufferInfo: BufferInfo<VertexAttr> | null = null;

export default abstract class Tofu extends Model {
  normalMatrix: Matrix4;
  state: State = "alive";
  stateChangedAt: number = 0;
  life: number = LIFE_MAX;
  alpha: number = 1.0;
  collider: SphereCollider;
  lastPosition: Vector3 = new Vector3(0, 0.5, 0);
  hue: number = 0;
  info: InfoTip;
  damage: number = 0;
  damageDisplay: DamageDisplay;
  ready: boolean = false;

  constructor(ge: Engine) {
    super(ge);

    this.modelMatrix.translate([0, 0.5, 0]);

    this.normalMatrix = new Matrix4();
    this.normalMatrix.translate([5, 1, -5]);
    this.normalMatrix.rotate(10, [0, 1, 0]);

    this.collider = new SphereCollider(this, new Vector3(0, 0, 0), 1);
    ge.registerCollider(this.collider);

    this.info = new InfoTip(ge, this);
    this.appendChild(this.info);
    this.damageDisplay = new DamageDisplay(ge, this);
    this.appendChild(this.damageDisplay);
  }

  get programInfo(): ProgramInfo<Attribute, Uniform> {
    return programInfo ||= this.initShader<Attribute, Uniform>({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });
  }

  get bufferInfo(): BufferInfo<VertexAttr> {
    return bufferInfo ||= this.initBuffer<VertexAttr>({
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
      instance: {}
    });
  }

  update({now}: Engine) {
    switch (this.state) {
    case "alive":
      this.alpha = 1.0;
      break;
    case "damage":
      if (this.damage < 5) {
        this.alpha = 0.5;
      } else {
        this.alpha = 1.0
      }
      break;
    case "dying":
      this.alpha = 100 > now % 200 ? 1.0 : 0.0;
      break;
    case "dead":
      this.alpha = 0.0;
      break;
    }

    if (!this.ready) {
      this.alpha = 0.0;
    }

    super.update(this.ge);
  }

  render({gl, camera}: Engine) {
    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex.buffer);
    gl.vertexAttribPointer(this.programInfo.attributes.vertexPosition, 3, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.position);
    gl.vertexAttribPointer(this.programInfo.attributes.vertexNormal, 3, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.normal);
    gl.vertexAttribPointer(this.programInfo.attributes.vertexColor, 4, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.color);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, this.modelMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.normalMatrix, false, this.normalMatrix);
    gl.uniform1i(this.programInfo.uniforms.state, State2Number[this.state]);
    gl.uniform1i(this.programInfo.uniforms.damage, this.damage);
    gl.uniform1f(this.programInfo.uniforms.alpha, this.alpha);
    gl.uniform1i(this.programInfo.uniforms.hue, this.hue);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index.buffer);
    gl.drawElements(gl.TRIANGLES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0);

    super.render(this.ge);
  }
}
