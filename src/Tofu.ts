import { Vector3, Matrix4 } from "./Matrix";
import vertShaderSrc from './Tofu.vert?raw';
import fragShaderSrc from './Tofu.frag?raw';
import Engine from './Engine';
import Model from './Model';
import type { BufferInfo, ProgramInfo } from './Model';
import { SphereCollider } from './Collider';
import InfoTip from './InfoTip';
import DamageDisplay from './DamageDisplay';
import TofuRenderer from './TofuRenderer';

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

export default abstract class Tofu extends Model {
  normalMatrix: Matrix4;
  state: State = "alive";
  stateChangedAt: number = 0;
  life: number = LIFE_MAX;
  alpha: number = 1.0;
  collider: SphereCollider;
  hue: number = 0;
  info: InfoTip;
  damage: number = 0;
  damageDisplay: DamageDisplay;
  ready: boolean = false;

  constructor(ge: Engine) {
    super(ge);

    this.normalMatrix = new Matrix4();
    this.normalMatrix.translate([5, 1, -5]);
    this.normalMatrix.rotate(10, [0, 1, 0]);

    this.collider = new SphereCollider(this, new Vector3(0, 0, 0), 1);
    ge.registerCollider(this.collider);

    this.info = new InfoTip(ge, this);
    this.appendChild(this.info);
    this.damageDisplay = new DamageDisplay(ge, this);
    this.appendChild(this.damageDisplay);

    this.rendererClass = TofuRenderer;
  }

  get programInfo(): ProgramInfo<Attribute, Uniform> {
    return this.ge.programCache[Tofu.name] ||= this.initShader<Attribute, Uniform>({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });
  }

  get bufferInfo(): BufferInfo<VertexAttr> {
    return this.ge.bufferCache[Tofu.name] ||= this.initBuffer<VertexAttr>({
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

  render(_: Engine) {
  }
}
