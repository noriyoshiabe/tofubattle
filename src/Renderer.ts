import Engine from "./Engine";
import { loadShader } from "./Util";
import Model from "./Model";

export interface Renderer {
  render(ge: Engine, models: Model[]): void;
};

export type RendererClass = (new (ge: Engine) => Renderer);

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
  vertexArray: WebGLVertexArrayObject | null;
};

export type InitBufferParams<VertexAttr extends string, InstanceAttr extends string = string> = {
  vertex: Record<VertexAttr, number[] | Float32Array>;
  index: number[] | Uint16Array;
  instance: Record<InstanceAttr, number[] | Float32Array>;
  attributeLocation: Record<VertexAttr | InstanceAttr, number>;
  attributeSize: Record<VertexAttr | InstanceAttr, number>;
};


export abstract class GLRenderer implements Renderer {
  ge: Engine;

  constructor(ge: Engine) {
    this.ge = ge;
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
        buffer: null,
        offset: {} as Record<VertexAttr, number>,
      },
      index: {
        buffer: null,
        count: 0,
      },
      instance: {
        buffer: null,
        offset: {} as Record<InstanceAttr, number>,
      },
      vertexArray: null,
    };

    info.vertexArray = gl.createVertexArray();
    gl.bindVertexArray(info.vertexArray);

    info.vertex.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, info.vertex.buffer);

    let vertex: Float32Array = new Float32Array();
    for (let name in params.vertex) {
      info.vertex.offset[name] = vertex.length * 4;
      vertex = Float32Array.of(...vertex, ...params.vertex[name]);

      if (4 < params.attributeSize[name]) { 
        for (let i = 0; i < params.attributeSize[name] / 4; ++i) {
          gl.enableVertexAttribArray(params.attributeLocation[name] + i);
          gl.vertexAttribPointer(params.attributeLocation[name] + i, params.attributeSize[name] / 4, gl.FLOAT, false, params.attributeSize[name] * 4, info.vertex.offset[name] + i * params.attributeSize[name]);
        }
      } else {
        gl.enableVertexAttribArray(params.attributeLocation[name]);
        gl.vertexAttribPointer(params.attributeLocation[name], params.attributeSize[name], gl.FLOAT, false, 0, info.vertex.offset[name]);
      }
    }

    gl.bufferData(gl.ARRAY_BUFFER, vertex, gl.STATIC_DRAW);

    info.index.buffer = gl.createBuffer();
    info.index.count = params.index.length;

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, info.index.buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, params.index instanceof Uint16Array ? params.index : new Uint16Array(params.index), gl.STATIC_DRAW);

    if (params.instance) {
      info.instance.buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, info.instance.buffer);

      let instanceVertex: Float32Array = new Float32Array();
      for (let name in params.instance) {
        info.instance.offset[name] = instanceVertex.length * 4;
        instanceVertex = Float32Array.of(...instanceVertex, ...params.instance[name]);

        if (4 < params.attributeSize[name]) { 
          for (let i = 0; i < params.attributeSize[name] / 4; ++i) {
            gl.enableVertexAttribArray(params.attributeLocation[name] + i);
            gl.vertexAttribPointer(params.attributeLocation[name] + i, params.attributeSize[name] / 4, gl.FLOAT, false, params.attributeSize[name] * 4, info.instance.offset[name] + i * params.attributeSize[name]);
            gl.vertexAttribDivisor(params.attributeLocation[name] + i, 1);
          }
        } else {
          gl.enableVertexAttribArray(params.attributeLocation[name]);
          gl.vertexAttribPointer(params.attributeLocation[name], params.attributeSize[name], gl.FLOAT, false, 0, info.instance.offset[name]);
          gl.vertexAttribDivisor(params.attributeLocation[name], 1);
        }
      }

      gl.bufferData(gl.ARRAY_BUFFER, instanceVertex, gl.DYNAMIC_DRAW);
    }

    gl.bindVertexArray(null);

    return info;
  }

  abstract render(ge: Engine, models: Model[]): void;
}

export interface HTMLRenderView<M extends Model> {
  el: HTMLElement;
  reset(): void;
  render(ge: Engine, model: M): void;
}

export abstract class HTMLRenderer<M extends Model, V extends HTMLRenderView<M>> implements Renderer {
  ge: Engine;
  views: Map<M, V> = new Map();

  abstract viewFactory(): new () => V;

  constructor(ge: Engine) {
    this.ge = ge;
  }

  render(ge: Engine, models: Model[]) {
    const modelsRemoved = new Set<M>(Array.from(this.views.keys()));

    (models as M[]).forEach((m) => {
      let view = this.views.get(m);
      if (!view) {
        view = new (this.viewFactory())();
        view.reset();
        ge.uiView.el.appendChild(view.el);
        this.views.set(m, view);
      }

      view.render(ge, m as M);
      modelsRemoved.delete(m);
    });

    modelsRemoved.forEach((m) => {
      let view = this.views.get(m);
      view && ge.uiView.el.removeChild(view.el);
      this.views.delete(m);
    });
  }
}
