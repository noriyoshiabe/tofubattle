import { Matrix4 } from "./Matrix";
import Engine from './Engine';
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import { concatBuffers } from "./Util";
import { createSphereMesh } from "./Mesh";

import type { BufferInfo, ProgramInfo } from './Renderer';
import vertShaderSrc from './Item.vert?raw';
import fragShaderSrc from './Item.frag?raw';

import Item from "./Item";

const Attributes = [
  "position",
  "normal",
  "modelMatrix",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectionMatrix",
  "viewMatrix",
  "normalMatrix",
  "color",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position" | "normal";
type InstanceAttr = "modelMatrix";

export default class ItemRenderer extends GLRenderer {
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

    const mesh = createSphereMesh({ radius: 0.5, widthSegments: 32, heightSegments: 16 });

    this.bufferInfo = this.initBuffer<VertexAttr, InstanceAttr>({
      vertex: {
        position: mesh.position,
        normal: mesh.normal,
      },
      index: mesh.index,
      instance: {
        modelMatrix: new Array(10 * 4 * 16).fill(0),
      },
    });
  }

  render(ge: Engine, models: Model[]) {
    const { gl, camera } = ge; 
    const items = models as Item[];

    const modelMatrix = concatBuffers(...items.map((i) => i.modelMatrix.buffer));

    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex.buffer);

    gl.enableVertexAttribArray(this.programInfo.attributes.position);
    gl.vertexAttribPointer(this.programInfo.attributes.position, 3, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.position);

    gl.enableVertexAttribArray(this.programInfo.attributes.normal);
    gl.vertexAttribPointer(this.programInfo.attributes.normal, 3, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.normal);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instance.buffer);

    gl.bufferSubData(gl.ARRAY_BUFFER, this.bufferInfo.instance.offset.modelMatrix, modelMatrix);
    for (let i = 0; i < 4; ++i) {
      gl.enableVertexAttribArray(this.programInfo.attributes.modelMatrix + i);
      gl.vertexAttribPointer(this.programInfo.attributes.modelMatrix + i, 4, gl.FLOAT, false, 64, this.bufferInfo.instance.offset.modelMatrix + i * 16);
      gl.vertexAttribDivisor(this.programInfo.attributes.modelMatrix + i, 1);
    }

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.normalMatrix, false, this.normalMatrix);

    const colors = [
      [1.0, 1.0, 0.5, 1.0],
      [1.0, 0.5, 0.5, 1.0],
      [0.5, 1.0, 1.0, 1.0],
      [0.5, 1.0, 0.5, 1.0],
      [1.0, 0.5, 1.0, 1.0],
      [0.5, 0.5, 1.0, 1.0],
    ];
    const index = Math.round(ge.now / 50) % colors.length;
    gl.uniform4fv(this.programInfo.uniforms.color, colors[index]);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index.buffer);
    gl.drawElementsInstanced(gl.TRIANGLES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0, items.length);
  }
}
