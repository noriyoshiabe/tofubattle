import { vec3, glMatrix } from "gl-matrix";
import Camera from './Camera';
import { Collider } from './Collider';
import Server from "./Server";
import type { ServerObserver } from "./Server";
import Peer from "./Peer";
import type { PeerObserver } from "./Peer";

export interface Model {
  initShader(gl: WebGL2RenderingContext): unknown;
  initBuffer(gl: WebGL2RenderingContext): unknown;
  update(ge: Engine): void;
  render(ge: Engine): void;
}

export type NetworkEventType = "ServerConnected" | "ServerDisconnected" | "PeerConnected" | "PeerDisconnected";

export type NetworkEvent = {
  type: NetworkEventType;
  data?: unknown;
};

export type Message = {
  type: number;
  peer: Peer;
  data: ArrayBuffer;
};

export default class Engine implements ServerObserver, PeerObserver {
  gl: WebGL2RenderingContext;
  shaderCache: Record<string, unknown> = {};
  bufferCache: Record<string, unknown> = {};
  camera: Camera;
  now: number = 0;
  dt: number = 0;
  keys: Record<string, number> = {};
  keySequence: Record<string, number> = {};
  colliderMap: Record<string, Array<Collider>> = {};

  srv: Server;
  srvConnected: boolean = false;
  peers: Array<Peer> = [];
  networkEvents: Array<NetworkEvent> = [];
  messageMap: Record<number, Array<Message>> = {};

  constructor(gl: WebGL2RenderingContext, srv: Server) {
    this.gl = gl;
    this.srv = srv;

    this.camera = new Camera();

    window.addEventListener("keydown", (e) => {
      if (this.keys[e.code]) {
        return;
      }
      this.keySequence[e.code] ||= 0;
      this.keySequence[e.code] = this.keySequence[e.code] + 1;
      this.keys[e.code] = this.keySequence[e.code];
    });

    window.addEventListener("keyup", (e) => {
      delete this.keys[e.code];
    });

    this.srv.addObserver(this);
  }

  run(update: (ge: Engine) => void) {
    const gl = this.gl;

    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const render = (timestamp: number) => {
      this.dt = timestamp - this.now || timestamp;
      this.now = timestamp;

      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      this.camera.update(this);

      update(this);

      this.networkEvents = [];
      this.messageMap = {};

      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }

  initShader<T>(model: Model): T {
    if (this.shaderCache[model.constructor.name])
      return this.shaderCache[model.constructor.name] as T;
    return model.initShader(this.gl) as T;
  }

  initBuffer<T>(model: Model): T {
    if (this.bufferCache[model.constructor.name])
      return this.bufferCache[model.constructor.name] as T;
    return model.initBuffer(this.gl) as T;
  }

  get moveVectorForKeyboard() {
    let v = vec3.fromValues(0, 0, 0);
    if (this.keys["KeyD"]) {
      v = vec3.fromValues(0, 0, 1);
      if (this.keys["KeyS"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyC"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["KeyC"]) {
      v = vec3.fromValues(-1, 0, 0);
      if (this.keys["KeyD"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyX"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["KeyX"]) {
      v = vec3.fromValues(0, 0, -1);
      if (this.keys["KeyC"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyS"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    } else if (this.keys["KeyS"]) {
      v = vec3.fromValues(1, 0, 0);
      if (this.keys["KeyX"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(45));
      } else if (this.keys["KeyD"]) {
        vec3.rotateY(v, v, [0, 0, 0], glMatrix.toRadian(-45));
      }
    }
    return v;
  }

  registerCollider(collider: Collider) {
    this.colliderMap[collider.target.constructor.name] ||= [];
    this.colliderMap[collider.target.constructor.name].push(collider);
  }

  unregisterCollider(collider: Collider) {
    this.colliderMap[collider.target.constructor.name] = (this.colliderMap[collider.target.constructor.name] ?? []).filter((c) => {
      return c !== collider;
    });;
  }

  queryrColliders(targetClass: new (...args: any[]) => any) {
    return this.colliderMap[targetClass.name] ?? [];
  }

  broadcast(data: ArrayBuffer) {
    for (const peer of this.peers) {
      peer.sendBinary(data);
    }
  }

  queryMessages(type: number) {
    return this.messageMap[type] ?? [];
  }

  onServerConnectedPeer(_: Server, peer: Peer) {
    peer.addObserver(this);
    this.peers.push(peer);
  }

  onServerDisonnectedPeer(_: Server, peer: Peer) {
    peer.removeObserver(this);
    this.peers = this.peers.filter((p) => p !== peer);
  }

  onServerConnected(_: Server) {
    this.srvConnected = true;
    this.networkEvents.push({type: "ServerConnected"});
  }

  onServerDisonnected(_: Server) {
    this.srvConnected = false;
    this.networkEvents.push({type: "ServerDisconnected"});
  }

  onPeerMessage(peer: Peer, data: object) {
    if (data instanceof ArrayBuffer) {
      const view = new Uint16Array(data);
      const type = view[0];

      this.messageMap[type] ||= [];
      this.messageMap[type].push({type, peer, data: data.slice(2)});
    }
  }
}
