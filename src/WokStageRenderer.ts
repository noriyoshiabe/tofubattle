import { Matrix4 } from "./Matrix";
import Engine from "./Engine";
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import WokStage, { Bounds } from "./WokStage";

import type { BufferInfo, ProgramInfo } from "./Renderer";
import vertShaderSrc from "./WokStage.vert?raw";
import fragShaderSrc from "./WokStage.frag?raw";

import gltf from "./assets/Wok.glb";
import { vertexFromGLTF, indexFromGLTF } from "./GLTFHelper";

const Attributes = [
  "position",
  "normal",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectViewMatrix",
  "modelMatrix",
  "transformMatrix",
  "baseColorFactor",
  "metallicFactor",
  "roughnessFactor",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = Attribute;

export default class WokStageRenderer extends GLRenderer {
  programInfo: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr>;
  transformMatrix: Matrix4;
  pbrMetallicRoughness: GLTFPBRMetallicRoughness;

  constructor(ge: Engine) {
    super(ge);

    const accessor = gltf.content.accessors[0];
    const scaleY = Bounds.yFromRadius.get(Bounds.radius)! / (accessor.max![1] - accessor.min![1]);
    const scaleXZ = Bounds.radius / accessor.max![0] * 1.02;
    const translateY = -accessor.min![1] - 0.0295;
    
    this.transformMatrix = new Matrix4();
    this.transformMatrix.scale([scaleXZ, scaleY, scaleXZ]);
    this.transformMatrix.translate([0, translateY, 0]);

    const position = vertexFromGLTF(gltf, 0);
    const normal = vertexFromGLTF(gltf, 1);
    const index = indexFromGLTF(gltf, 2);

    this.programInfo = this.initShader({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.bufferInfo = this.initBuffer<VertexAttr>({
      vertex: {
        position,
        normal,
      },
      index,
      instance: {},
      attributeLocation: {
        position: this.programInfo.attributes.position,
        normal: this.programInfo.attributes.normal,
      },
      attributeSize: {
        position: 3,
        normal: 3,
      },
    });

    this.pbrMetallicRoughness = gltf.content.materials[0].pbrMetallicRoughness;
  }

  render(ge: Engine, models: Model[]) {
    if (!models[0]) return;

    const { gl, camera } = ge; 
    const stage = models[0] as WokStage;

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, stage.modelMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.transformMatrix, false, this.transformMatrix);

    gl.uniform4f(this.programInfo.uniforms.baseColorFactor, ...this.pbrMetallicRoughness.baseColorFactor);

    gl.uniform1f(this.programInfo.uniforms.metallicFactor, this.pbrMetallicRoughness.metallicFactor);
    gl.uniform1f(this.programInfo.uniforms.roughnessFactor, this.pbrMetallicRoughness.roughnessFactor);

    gl.bindVertexArray(this.bufferInfo.vertexArray);
    gl.drawElements(gl.TRIANGLES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }
}
