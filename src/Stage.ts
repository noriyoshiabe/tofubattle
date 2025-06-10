import { Vector3 } from "./Matrix";
import vertShaderSrc from './Stage.vert?raw';
import fragShaderSrc from './Stage.frag?raw';
import Engine from './Engine';
import Model from './Model';
import type { BufferInfo, ProgramInfo } from './Model';
import Axis from './Axis';

const Attributes = [
  "vertexPosition",
  "vertexColor",
  "instancePosition",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectionMatrix",
  "viewMatrix",
  "modelMatrix",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = "position" | "color";
type InstanceAttr = "position";

export default class Stage extends Model {
  programInfo: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr, InstanceAttr>;

  minX: number = -19.5;
  maxX: number = 19.5;
  minY: number = 0.5;
  maxY: number = Infinity;
  minZ: number = -19.5;
  maxZ: number = 19.5;

  tileCount: number;

  constructor(ge: Engine) {
    super(ge);

    this.programInfo = this.initShader<Attribute, Uniform>({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    let instancePositions = [];
    for (let x = this.minX - 0.5; x <= this.maxX - 0.5; x++) {
      for (let z = this.minZ - 0.5; z <= this.maxZ - 0.5; z++) {
        instancePositions.push(x, 0, z);
      }
    }
    this.tileCount = instancePositions.length / 3;

    this.bufferInfo = this.initBuffer<VertexAttr, InstanceAttr>({
      vertex: {
        position: [
          0.0, 0.0, 0.0,
          0.0, 0.0, 1.0,
          1.0, 0.0, 0.0,
          1.0, 0.0, 1.0,
        ],
        color: [
          0.5, 0.5, 0.8, 1.0,
          0.5, 0.5, 0.8, 1.0,
          0.5, 0.5, 0.8, 1.0,
          0.5, 0.5, 0.8, 1.0,
        ],
      },
      index: [
        0, 1, 3, 2,
      ],
      instance: {
        position: instancePositions,
      }
    });

    this.appendChild(new Axis(ge));
  }

  clampPosition(p: Vector3) {
    p.x = Math.max(p.x, this.minX);
    p.x = Math.min(p.x, this.maxX);
    p.y = Math.max(p.y, this.minY);
    p.y = Math.min(p.y, this.maxY);
    p.z = Math.max(p.z, this.minZ);
    p.z = Math.min(p.z, this.maxZ);
  }

  update(ge: Engine) {
    super.update(ge);
  }

  render({gl, camera}: Engine) {
    gl.useProgram(this.programInfo.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.vertex.buffer);

    gl.enableVertexAttribArray(this.programInfo.attributes.vertexPosition);
    gl.vertexAttribPointer(this.programInfo.attributes.vertexPosition, 3, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.position);

    gl.enableVertexAttribArray(this.programInfo.attributes.vertexColor);
    gl.vertexAttribPointer(this.programInfo.attributes.vertexColor, 4, gl.FLOAT, false, 0, this.bufferInfo.vertex.offset.color);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufferInfo.instance.buffer);

    gl.enableVertexAttribArray(this.programInfo.attributes.instancePosition);
    gl.vertexAttribPointer(this.programInfo.attributes.instancePosition, 3, gl.FLOAT, false, 0, this.bufferInfo.instance.offset.position);
    gl.vertexAttribDivisor(this.programInfo.attributes.instancePosition, 1);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectionMatrix, false, camera.projectionMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.viewMatrix, false, camera.viewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, this.modelMatrix);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bufferInfo.index.buffer);
    gl.drawElementsInstanced(gl.LINE_LOOP, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0, this.tileCount);

    super.render(this.ge);
  }
}
