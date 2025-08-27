import Engine from "./Engine";
import { GLRenderer } from "./Renderer";
import Model from "./Model";
import Water from "./Water";

import type { BufferInfo, ProgramInfo } from "./Renderer";
import vertShaderSrc from "./Water.vert?raw";
import fragShaderSrc from "./Water.frag?raw";
import fragShaderSrcSteam from "./WaterSteam.frag?raw";
import { Matrix4 } from "./Matrix";

const Attributes = [
  "position",
] as const;
type Attribute = typeof Attributes[number];

const Uniforms = [
  "projectViewMatrix",
  "modelMatrix",
  "time",
] as const;
type Uniform = typeof Uniforms[number];

type VertexAttr = Attribute;

export default class WaterRenderer extends GLRenderer {
  programInfo: ProgramInfo<Attribute, Uniform>;
  programInfoSteam: ProgramInfo<Attribute, Uniform>;
  bufferInfo: BufferInfo<VertexAttr>;

  constructor(ge: Engine) {
    super(ge);

    this.programInfo = this.initShader({
      vertShaderSrc,
      fragShaderSrc,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.programInfoSteam = this.initShader({
      vertShaderSrc,
      fragShaderSrc: fragShaderSrcSteam,
      attributes: Attributes,
      uniforms: Uniforms,
    });

    this.bufferInfo = this.initBuffer<VertexAttr>({
      vertex: {
        position: [
          -1,  0, -1,
          -1,  0,  1,
           1,  0,  1,
           1,  0, -1,
        ],
      },
      index: [
        0, 1, 2, 0, 2, 3,
      ],
      instance: {},
      attributeLocation: {
        position: this.programInfo.attributes.position,
      },
      attributeSize: {
        position: 3,
      },
    });
  }

  render(ge: Engine, models: Model[]) {
    if (!models[0]) return;

    const { gl, camera } = ge;
    const water = models[0] as Water; 

    let modelMatrixSteam = water.modelMatrixSteam;
    if (camera.rotation != 0) {
      modelMatrixSteam = Matrix4.fromRotation(camera.rotation, [0, 1, 0]).multiply(water.modelMatrixSteam);
    }

    gl.useProgram(this.programInfo.program);

    gl.uniformMatrix4fv(this.programInfo.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfo.uniforms.modelMatrix, false, water.modelMatrix);
    gl.uniform1f(this.programInfo.uniforms.time, ge.now % (1000 * 60));

    gl.bindVertexArray(this.bufferInfo.vertexArray);
    gl.drawElements(gl.TRIANGLES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);

    gl.useProgram(this.programInfoSteam.program);

    gl.uniformMatrix4fv(this.programInfoSteam.uniforms.projectViewMatrix, false, camera.projectViewMatrix);
    gl.uniformMatrix4fv(this.programInfoSteam.uniforms.modelMatrix, false, modelMatrixSteam);
    gl.uniform1f(this.programInfoSteam.uniforms.time, ge.now % (1000 * 60) / 1000.0);

    gl.bindVertexArray(this.bufferInfo.vertexArray);
    gl.drawElements(gl.TRIANGLES, this.bufferInfo.index.count, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }
}
