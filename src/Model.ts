import Engine from './Engine';
import { Matrix4 } from "./Matrix";
import { loadShader } from './Util';
import type { RendererClass } from './Renderer';

export type ProgramInfo<Attribute extends string, Uniform extends string = string> = {
  program: WebGLProgram | null;
  attributes: Record<Attribute, number>;
  uniforms: Record<Uniform, WebGLUniformLocation | null>;
};

type InitShaderParams<Attribute extends string, Uniform extends string = string> = {
  vertShaderSrc: string;
  fragShaderSrc: string;
  attributes: readonly Attribute[];
  uniforms: readonly Uniform[];
};

export type BufferInfo<VertexAttr extends string, InstanceAttr extends string = string> = {
  vertex: {
    buffer: WebGLBuffer | null;
    offset: Record<VertexAttr, number>;
  };
  index: {
    buffer: WebGLBuffer | null;
    count: number;
  };
  instance: {
    buffer: WebGLBuffer | null;
    offset: Record<InstanceAttr, number>;
  };
};

export type InitBufferParams<VertexAttr extends string, InstanceAttr extends string = string> = {
  vertex: Record<VertexAttr, number[]>;
  index: number[];
  instance: Record<InstanceAttr, number[]>;
};

export default class Model {
  ge: Engine;
  modelMatrix: Matrix4 = new Matrix4();
  children: Model[] = [];
  parent: Model | null = null;
  rendererClass: RendererClass | null = null;

  constructor(ge: Engine) {
    this.ge = ge;
  }

  appendChild(child: Model) {
    this.children.push(child);
    child.parent = this;
  }

  get position() {
    let position = this.modelMatrix.translation();
    if (this.parent) {
      position.transformMat4(this.parent.modelMatrix);
    } 
    return position;
  }

  get focusPoint() {
    return this.position;
  }

  initShader<Attribute extends string, Uniform extends string = string>(
    { vertShaderSrc, fragShaderSrc, attributes, uniforms }: InitShaderParams<Attribute, Uniform>
  ): ProgramInfo<Attribute, Uniform> {
    const gl = this.ge.gl;
    const shaderProgram = gl.createProgram();

    gl.attachShader(shaderProgram, loadShader(gl, gl.VERTEX_SHADER, vertShaderSrc));
    gl.attachShader(shaderProgram, loadShader(gl, gl.FRAGMENT_SHADER, fragShaderSrc));
    gl.linkProgram(shaderProgram);

    if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
      throw new Error(`Unable to initialize the shader program: ${gl.getProgramInfoLog(shaderProgram)}`);
    }

    let info: ProgramInfo<Attribute, Uniform> = {
      program: shaderProgram,
      attributes: {} as Record<Attribute, number>,
      uniforms: {} as Record<Uniform, WebGLUniformLocation | null>,
    };

    for (let name of attributes) {
      info.attributes[name] = gl.getAttribLocation(shaderProgram, name);
    }

    for (let name of uniforms) {
      info.uniforms[name] = gl.getUniformLocation(shaderProgram, name);
    }

    return info;
  }

  initBuffer<VertexAttr extends string, InstanceAttr extends string = string>(
    params: InitBufferParams<VertexAttr, InstanceAttr>
  ): BufferInfo<VertexAttr, InstanceAttr> {
    const gl = this.ge.gl;

    let info: BufferInfo<VertexAttr, InstanceAttr> = {
      vertex: {
        buffer: gl.createBuffer(),
        offset: {} as Record<VertexAttr, number>,
      },
      index: {
        buffer: gl.createBuffer(),
        count: 0,
      },
      instance: {
        buffer: null,
        offset: {} as Record<InstanceAttr, number>,
      }
    };

    let vertex: number[] = [];
    for (let name in params.vertex) {
      info.vertex.offset[name] = vertex.length * 4;
      vertex = vertex.concat(params.vertex[name]);
    }

    info.vertex.buffer = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, info.vertex.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertex), gl.STATIC_DRAW);

    info.index.buffer = gl.createBuffer();
    info.index.count = params.index.length;

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, info.index.buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(params.index), gl.STATIC_DRAW);

    if (params.instance) {
      info.instance.buffer = gl.createBuffer();

      let instanceVertex: number[] = [];
      for (let name in params.instance) {
        info.instance.offset[name] = instanceVertex.length * 4;
        instanceVertex = instanceVertex.concat(params.instance[name]);
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, info.instance.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(instanceVertex), gl.DYNAMIC_DRAW);
    }

    return info;
  }

  update(ge: Engine) {
    this.children.forEach((c) => c.update(ge));
  }

  render(ge: Engine) {
    this.children.forEach((c) => c.render(ge));
  }
}
