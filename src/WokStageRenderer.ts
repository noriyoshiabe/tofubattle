import { Matrix4 } from "./Matrix";
import Engine from "./Engine";
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import WokStage, { Bounds } from "./WokStage";

import type { BufferInfo, ProgramInfo } from "./Renderer";
import vertShaderSrc from "./WokStage.vert?raw";
import fragShaderSrc from "./WokStage.frag?raw";
import pbrMatrialFragShaderSrc from "./_pbrMaterial.frag?raw";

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
  "normalMatrix",
  "baseColorFactor",
  "metallicFactor",
  "roughnessFactor",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = Attribute;

export default class WokStageRenderer extends GLRenderer {
  programInfo: ProgramInfo<Attribute, Uniform>;
  pbrMetallicRoughness: GLTFPBRMetallicRoughness;

  bufferInfoBowl: BufferInfo<VertexAttr>;
  transformMatrixBowl: Matrix4;
  normalMatrixBowl: Matrix4;

  bufferInfoHandle: BufferInfo<VertexAttr>;
  transformMatrixHandle1: Matrix4;
  normalMatrixHandle1: Matrix4;
  transformMatrixHandle2: Matrix4;
  normalMatrixHandle2: Matrix4;

  constructor(ge: Engine) {
    super(ge);

    this.programInfo = this.initShader({
      vertShaderSrc,
      fragShaderSrc: pbrMatrialFragShaderSrc + "\n" + fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.pbrMetallicRoughness = gltf.content.materials[0].pbrMetallicRoughness;

    const accessor = gltf.content.accessors[0];
    const scaleY = Bounds.yFromRadius.get(Bounds.radius)! / (accessor.max![1] - accessor.min![1]);
    const scaleXZ = Bounds.radius / accessor.max![0] * 1.02;
    const translateY = -accessor.min![1] - 0.0295;

    this.transformMatrixBowl = new Matrix4();
    this.transformMatrixBowl.scale([scaleXZ, scaleY, scaleXZ]);
    this.transformMatrixBowl.translate([0, translateY, 0]);

    this.normalMatrixBowl = this.transformMatrixBowl.clone().invert().transpose();

    const positionBowl = vertexFromGLTF(gltf, 0);
    const normalBowl = vertexFromGLTF(gltf, 1);
    const indexBowl = indexFromGLTF(gltf, 2);

    this.bufferInfoBowl = this.initBuffer<VertexAttr>({
      vertex: {
        position: positionBowl,
        normal: normalBowl,
      },
      index: indexBowl,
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

    this.transformMatrixHandle1 = new Matrix4();
    this.transformMatrixHandle1.translate([-15, 4.5, 15]);
    this.transformMatrixHandle1.scale([4, 4, 4]);
    this.transformMatrixHandle1.rotate(-20, [1, 0, 1]);
    this.transformMatrixHandle1.rotate(60, [0, 1, 0]);

    this.normalMatrixHandle1 = this.transformMatrixHandle1.clone().invert().transpose();

    this.transformMatrixHandle2 = Matrix4.fromRotation(180, [0, 1, 0]).multiply(this.transformMatrixHandle1);
    this.normalMatrixHandle2 = this.transformMatrixHandle2.clone().invert().transpose();

    const positionHandle = vertexFromGLTF(gltf, 3);
    const normalHandle = vertexFromGLTF(gltf, 4);
    const indexHandle = indexFromGLTF(gltf, 5);

    this.bufferInfoHandle = this.initBuffer<VertexAttr>({
      vertex: {
        position: positionHandle,
        normal: normalHandle,
      },
      index: indexHandle,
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
  }

  render(ge: Engine, models: Model[]) {
    if (!models[0]) return;

    const { gl, camera } = ge; 
    const stage = models[0] as WokStage;

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, stage.modelMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.transformMatrix, false, this.transformMatrixBowl);
    gl.uniformMatrix4fv(this.programInfo.uniforms.normalMatrix, false, this.normalMatrixBowl);

    gl.uniform4f(this.programInfo.uniforms.baseColorFactor, ...this.pbrMetallicRoughness.baseColorFactor);
    gl.uniform1f(this.programInfo.uniforms.metallicFactor, this.pbrMetallicRoughness.metallicFactor);
    gl.uniform1f(this.programInfo.uniforms.roughnessFactor, this.pbrMetallicRoughness.roughnessFactor);

    gl.bindVertexArray(this.bufferInfoBowl.vertexArray);
    gl.drawElements(gl.TRIANGLES, this.bufferInfoBowl.index.count, gl.UNSIGNED_SHORT, 0);

    gl.uniformMatrix4fv(this.programInfo.uniforms.transformMatrix, false, this.transformMatrixHandle1);
    gl.uniformMatrix4fv(this.programInfo.uniforms.normalMatrix, false, this.normalMatrixHandle1);

    gl.bindVertexArray(this.bufferInfoHandle.vertexArray);
    gl.drawElements(gl.TRIANGLES, this.bufferInfoHandle.index.count, gl.UNSIGNED_SHORT, 0);

    gl.uniformMatrix4fv(this.programInfo.uniforms.transformMatrix, false, this.transformMatrixHandle2);
    gl.uniformMatrix4fv(this.programInfo.uniforms.normalMatrix, false, this.normalMatrixHandle2);

    gl.drawElements(gl.TRIANGLES, this.bufferInfoHandle.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }
}
