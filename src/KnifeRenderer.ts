import { Matrix4 } from "./Matrix";
import Engine from "./Engine";
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import Knife, { BladeBounds } from "./Knife";

import type { BufferInfo, ProgramInfo } from "./Renderer";
import vertShaderSrcBlade from "./KnifeBlade.vert?raw";
import fragShaderSrcBlade from "./KnifeBlade.frag?raw";
import vertShaderSrcHandle from "./KnifeHandle.vert?raw";
import fragShaderSrcHandle from "./KnifeHandle.frag?raw";
import directionalLightingFragShaderSrc from "./_directionalLighting.frag?raw";
import pbrMatrialFragShaderSrc from "./_pbrMaterial.frag?raw";

import gltf from "./assets/Knife.glb";
import { vertexFromGLTF, indexFromGLTF } from "./GLTFHelper";

const AttributesBlade = [
  "position",
  "normal",
] as const;
type AttributeBlade = typeof AttributesBlade[number];

const UniformsBlade = [
  "projectViewMatrix",
  "modelMatrix",
  "transformMatrix",
] as const;
type UniformBlade = typeof UniformsBlade[number];

type VertexAttrBlade = AttributeBlade;

const AttributesHandle = [
  "position",
  "normal",
] as const;
type AttributeHandle = typeof AttributesHandle[number];

const UniformsHandle = [
  "projectViewMatrix",
  "modelMatrix",
  "transformMatrix",
  "normalMatrix",
  "baseColorFactor",
  "metallicFactor",
  "roughnessFactor",
] as const;
type UniformHandle = typeof UniformsHandle[number];

type VertexAttrHandle = AttributeHandle;

export default class KnifeRenderer extends GLRenderer {
  programInfoBlade: ProgramInfo<AttributeBlade, UniformBlade>;
  bufferInfoBlade: BufferInfo<VertexAttrBlade>;
  transformMatrixBlade: Matrix4;
  programInfoHandle: ProgramInfo<AttributeHandle, UniformHandle>;
  bufferInfoHandle: BufferInfo<VertexAttrHandle>;
  transformMatrixHandle: Matrix4;
  normalMatrixHandle: Matrix4;
  pbrMetallicRoughnessHandle: GLTFPBRMetallicRoughness;
  bufferInfoRivet: BufferInfo<VertexAttrBlade>;
  transformMatrixRivet1: Matrix4;
  transformMatrixRivet2: Matrix4;

  constructor(ge: Engine) {
    super(ge);

    this.transformMatrixBlade = new Matrix4();
    this.transformMatrixBlade.scale([BladeBounds.maxX, BladeBounds.maxY, BladeBounds.maxZ + 0.1]);
    this.transformMatrixBlade.translate([0, 1, 0]);
    this.transformMatrixBlade.rotate(90, [0, 1, 0]);

    const positionBlade = vertexFromGLTF(gltf, 0);
    const normalBlade = vertexFromGLTF(gltf, 1);
    const indexBlade = indexFromGLTF(gltf, 2);

    this.programInfoBlade = this.initShader({
      vertShaderSrc: vertShaderSrcBlade,
      fragShaderSrc: directionalLightingFragShaderSrc + "\n" + fragShaderSrcBlade,
      attributes: AttributesBlade,
      uniforms: UniformsBlade,
    });

    this.bufferInfoBlade = this.initBuffer<VertexAttrBlade>({
      vertex: {
        position: positionBlade,
        normal: normalBlade,
      },
      index: indexBlade,
      instance: {},
      attributeLocation: {
        position: this.programInfoBlade.attributes.position,
        normal: this.programInfoBlade.attributes.normal,
      },
      attributeSize: {
        position: 3,
        normal: 3,
      },
    });

    this.transformMatrixHandle = new Matrix4();
    this.transformMatrixHandle.scale([BladeBounds.maxX * 0.6, BladeBounds.maxY * 0.45, BladeBounds.maxZ + 0.5]);
    this.transformMatrixHandle.translate([-2.8, 1 * 3.5, 0]);
    this.transformMatrixHandle.rotate(90, [0, 1, 0]);

    this.normalMatrixHandle = this.transformMatrixHandle.clone().invert().transpose();

    const positionHandle = vertexFromGLTF(gltf, 3);
    const normalHandle = vertexFromGLTF(gltf, 4);
    const indexHandle = indexFromGLTF(gltf, 5);

    this.programInfoHandle = this.initShader({
      vertShaderSrc: vertShaderSrcHandle,
      fragShaderSrc: pbrMatrialFragShaderSrc + "\n" + fragShaderSrcHandle,
      attributes: AttributesHandle,
      uniforms: UniformsHandle,
    });

    this.bufferInfoHandle = this.initBuffer<VertexAttrHandle>({
      vertex: {
        position: positionHandle,
        normal: normalHandle,
      },
      index: indexHandle,
      instance: {},
      attributeLocation: {
        position: this.programInfoHandle.attributes.position,
        normal: this.programInfoHandle.attributes.normal,
      },
      attributeSize: {
        position: 3,
        normal: 3,
      },
    });

    this.pbrMetallicRoughnessHandle = gltf.content.materials[1].pbrMetallicRoughness;

    const positionRivet = vertexFromGLTF(gltf, 6);
    const normalRivet = vertexFromGLTF(gltf, 7);
    const indexRivet = indexFromGLTF(gltf, 8);

    this.bufferInfoRivet = this.initBuffer<VertexAttrBlade>({
      vertex: {
        position: positionRivet,
        normal: normalRivet,
      },
      index: indexRivet,
      instance: {},
      attributeLocation: {
        position: this.programInfoBlade.attributes.position,
        normal: this.programInfoBlade.attributes.normal,
      },
      attributeSize: {
        position: 3,
        normal: 3,
      },
    });

    this.transformMatrixRivet1 = new Matrix4();
    this.transformMatrixRivet1.scale([0.6, 0.6, 0.6]);
    this.transformMatrixRivet1.translate([-23.5, 13.25, 0]);
    this.transformMatrixRivet1.rotate(90, [1, 0, 0]);

    this.transformMatrixRivet2 = new Matrix4();
    this.transformMatrixRivet2.scale([0.6, 0.6, 0.6]);
    this.transformMatrixRivet2.translate([-35.5, 13.25, 0]);
    this.transformMatrixRivet2.rotate(90, [1, 0, 0]);
  }

  render(ge: Engine, models: Model[]) {
    if (!models[0]) return;

    const { gl, camera } = ge; 
    const knife = models[0] as Knife;

    gl.useProgram(this.programInfoBlade.program);

    gl.uniformMatrix4fv(this.programInfoBlade.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfoBlade.uniforms.modelMatrix, false, knife.modelMatrix);
    gl.uniformMatrix4fv(this.programInfoBlade.uniforms.transformMatrix, false, this.transformMatrixBlade);

    gl.bindVertexArray(this.bufferInfoBlade.vertexArray);
    gl.drawElements(gl.TRIANGLES, this.bufferInfoBlade.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
    
    gl.uniformMatrix4fv(this.programInfoBlade.uniforms.transformMatrix, false, this.transformMatrixRivet1);

    gl.bindVertexArray(this.bufferInfoRivet.vertexArray);
    gl.drawElements(gl.TRIANGLES, this.bufferInfoRivet.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);

    gl.uniformMatrix4fv(this.programInfoBlade.uniforms.transformMatrix, false, this.transformMatrixRivet2);

    gl.bindVertexArray(this.bufferInfoRivet.vertexArray);
    gl.drawElements(gl.TRIANGLES, this.bufferInfoRivet.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);

    gl.useProgram(this.programInfoHandle.program);

    gl.uniformMatrix4fv(this.programInfoHandle.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfoHandle.uniforms.modelMatrix, false, knife.modelMatrix);
    gl.uniformMatrix4fv(this.programInfoHandle.uniforms.transformMatrix, false, this.transformMatrixHandle);
    gl.uniformMatrix4fv(this.programInfoHandle.uniforms.normalMatrix, false, this.normalMatrixHandle);

    gl.uniform4f(this.programInfoHandle.uniforms.baseColorFactor, ...this.pbrMetallicRoughnessHandle.baseColorFactor);
    gl.uniform1f(this.programInfoHandle.uniforms.metallicFactor, this.pbrMetallicRoughnessHandle.metallicFactor);
    gl.uniform1f(this.programInfoHandle.uniforms.roughnessFactor, this.pbrMetallicRoughnessHandle.roughnessFactor);

    gl.bindVertexArray(this.bufferInfoHandle.vertexArray);
    gl.drawElements(gl.TRIANGLES, this.bufferInfoHandle.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }
}
