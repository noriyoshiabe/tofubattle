import { Matrix4 } from "./Matrix";
import Engine from "./Engine";
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import ManaitaStage, { Bounds } from "./ManaitaStage";

import type { BufferInfo, ProgramInfo } from "./Renderer";
import vertShaderSrc from "./ManaitaStage.vert?raw";
import fragShaderSrc from "./ManaitaStage.frag?raw";
import pbrMatrialFragShaderSrc from "./_pbrMaterial.frag?raw";

import gltf from "./assets/Manaita.glb";
import { vertexFromGLTF, indexFromGLTF } from "./GLTFHelper";
import textureImgUrl from "./assets/Manaita.jpg"

const Attributes = [
  "position",
  "normal",
  "textureCoord",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectViewMatrix",
  "modelMatrix",
  "transformMatrix",
  "normalMatrix",
  "texture",
  "metallicFactor",
  "roughnessFactor",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = Attribute;

export default class ManaitaStageRenderer extends GLRenderer {
  programInfo: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr>;
  texture: WebGLTexture;
  transformMatrix: Matrix4;
  normalMatrix: Matrix4;
  pbrMetallicRoughness: GLTFPBRMetallicRoughness;

  constructor(ge: Engine) {
    super(ge);

    this.transformMatrix = new Matrix4();
    this.transformMatrix.rotate(90 + Bounds.rotateAngle, [0, 1, 0]);
    this.transformMatrix.scale([Bounds.maxZ, 1, Bounds.maxX]);
    this.transformMatrix.translate([0, -1, 0]);

    this.normalMatrix = this.transformMatrix.clone().invert().transpose();

    const position = vertexFromGLTF(gltf, 0);
    const normal = vertexFromGLTF(gltf, 1);
    const textureCoord = vertexFromGLTF(gltf, 2);
    const index = indexFromGLTF(gltf, 3);

    this.programInfo = this.initShader({
      vertShaderSrc,
      fragShaderSrc: pbrMatrialFragShaderSrc + "\n" + fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.bufferInfo = this.initBuffer<VertexAttr>({
      vertex: {
        position,
        normal,
        textureCoord,
      },
      index,
      instance: {},
      attributeLocation: {
        position: this.programInfo.attributes.position,
        normal: this.programInfo.attributes.normal,
        textureCoord: this.programInfo.attributes.textureCoord,
      },
      attributeSize: {
        position: 3,
        normal: 3,
        textureCoord: 2,
      },
    });

    this.pbrMetallicRoughness = gltf.content.materials[0].pbrMetallicRoughness;

    const gl = this.ge.gl;
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));

    const image = new Image();
    image.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
    };
    image.src = textureImgUrl;
  }

  render(ge: Engine, models: Model[]) {
    if (!models[0]) return;

    const { gl, camera } = ge;
    const stage = models[0] as ManaitaStage;

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, stage.modelMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.transformMatrix, false, this.transformMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.normalMatrix, false, this.normalMatrix);

    gl.uniform1f(this.programInfo.uniforms.metallicFactor, this.pbrMetallicRoughness.metallicFactor);
    gl.uniform1f(this.programInfo.uniforms.roughnessFactor, this.pbrMetallicRoughness.roughnessFactor);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.uniform1i(this.programInfo.uniforms.texture, 0);

    gl.bindVertexArray(this.bufferInfo.vertexArray);
    gl.drawElements(gl.TRIANGLES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }
}
