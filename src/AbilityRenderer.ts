import { Matrix4, Vector3 } from "./Matrix";
import Engine from "./Engine";
import { GLRenderer } from "./Renderer";
import Ability, { AbilityType } from "./Ability";
import Model from "./Model";
import Tofu, { TofuState } from "./Tofu";
import { concatBuffers } from "./Util";

import type { BufferInfo, ProgramInfo } from "./Renderer";
import vertShaderSrc from "./Ability.vert?raw";
import fragShaderSrc from "./Ability.frag?raw";
import textureImgUrl from "./assets/ability.svg"

const Attributes = [
  "position",
  "textureCoord",
  "modelMatrix",
  "textureOffset",
  "alpha",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectViewMatrix",
  "texture",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position" | "textureCoord";
type InstanceAttr = "modelMatrix" | "textureOffset" | "alpha";

const MAX_ITEM = 50;

export default class AbilityRenderer extends GLRenderer {
  programInfo: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr, InstanceAttr>;
  texture: WebGLTexture;
  billboardMatrix: Matrix4;
  shieldMatrix: Matrix4;

  constructor(ge: Engine) {
    super(ge);

    this.billboardMatrix = new Matrix4();
    this.billboardMatrix.lookAt([0, 0, 0], ge.camera.eyeVector, [0, 1, 0]);
    this.billboardMatrix.invert();

    this.shieldMatrix = new Matrix4();
    this.shieldMatrix.lookAt([0, 0, 0], [0, 1, 0], [0, 0, 1]);
    this.shieldMatrix.invert();
    this.shieldMatrix = Matrix4.fromScaling([2, 1, 2]).multiply(this.shieldMatrix);
    this.shieldMatrix[13] = -0.45;

    this.programInfo = this.initShader({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.bufferInfo = this.initBuffer<VertexAttr, InstanceAttr>({
      vertex: {
        position: [
           0.5,  0.5, 0.0,
           0.5, -0.5, 0.0,
          -0.5, -0.5, 0.0,
          -0.5,  0.5, 0.0,
        ],
        textureCoord: [
           0.0, 0.0, 0.0, 0.25, 0.25, 0.25, 0.25, 0.0,
        ],
      },
      index: [
        0, 1, 2, 0, 2, 3,
      ],
      instance: {
        modelMatrix: new Array(MAX_ITEM * 4 * 16).fill(0),
        textureOffset: new Array(MAX_ITEM * 4 * 2).fill(0),
        alpha: new Array(MAX_ITEM * 4).fill(0),
      },
      attributeLocation: {
        position: this.programInfo.attributes.position,
        textureCoord: this.programInfo.attributes.textureCoord,
        modelMatrix: this.programInfo.attributes.modelMatrix,
        textureOffset: this.programInfo.attributes.textureOffset,
        alpha: this.programInfo.attributes.alpha,
      },
      attributeSize: {
        position: 3,
        textureCoord: 2,
        modelMatrix: 16,
        textureOffset: 2,
        alpha: 1,
      }
    });

    const gl = this.ge.gl;
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0,gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));

    const image = new Image();
    image.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
    };
    image.src = textureImgUrl;
  }

  render(ge: Engine, models: Model[]) {
    const { gl, camera } = ge; 
    const abilities = models as Ability[];

    const modelMatrix = concatBuffers(...abilities.map((a) => this.modelMatrixForAbility(a).buffer));
    const textureOffset = new Float32Array(abilities.map((a) => this.textureOffsetForAbility(a)).flat());
    const alpha = new Float32Array(abilities.map((a) => this.alphaForAbility(a)));

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instance.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.modelMatrix, modelMatrix);
    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.textureOffset, textureOffset);
    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.alpha, alpha);

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.uniform1i(this.programInfo.uniforms.texture, 0);

    gl.bindVertexArray(this.bufferInfo.vertexArray);
    gl.drawElementsInstanced(gl.TRIANGLES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0, abilities.length);
    gl.bindVertexArray(null);
  }

  modelMatrixForAbility(ability: Ability) {
    if (!ability.question && ability.type == AbilityType.Shield) {
      return ability.worldMatrix.clone().multiply(this.shieldMatrix);
    } else {
      let t = new Vector3(0, ability.boundY, 0);
      if (ability.parent instanceof Tofu) {
        if (ability.type == AbilityType.Magnum) {
          t.add([-1, 1.95, -1]);
        } else {
          t.add([-1, 1.75, -1]);
        }
      }
      return ability.worldMatrix.clone().translate(t).multiply(this.billboardMatrix);
    }
  }

  alphaForAbility(ability: Ability) {
    if (ability.parent instanceof Tofu && ability.parent.state == TofuState.Dead) {
      return 0;
    }

    if (ability.type == AbilityType.None) {
      return 0;
    } else {
      if (3000 >= ability.timeLeft) {
        return 100 < ability.timeLeft % 200 ? 0 : 1;
      } else {
        return 1;
      }
    }
  }

  textureOffsetForAbility(ability: Ability) {
    if (!ability.question) {
      switch (ability.type) {
      case AbilityType.SpeedDown:
        return [0.25, 0];
      case AbilityType.SpeedUp:
        return [0.5, 0];
      case AbilityType.ShotGun:
        return [0.75, 0];
      case AbilityType.Shield:
        return [0, 0.25];
      case AbilityType.Magnum:
        return [0.25, 0.25];
      case AbilityType.AutoRecovery:
        return [0.5, 0.25];
      }
    }
    return [0, 0];
  }
}
