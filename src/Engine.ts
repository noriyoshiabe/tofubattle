import Camera from './Camera';
import Controller from './Controller';
import { Collider } from './Collider';
import Server from "./Server";
import type { ServerObserver } from "./Server";
import Peer from "./Peer";
import type { PeerObserver } from "./Peer";
import UIView from "./UIView";
import { Setting } from './Setting';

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
  camera: Camera;
  controller: Controller;
  uiView: UIView;
  now: number = 0;
  dt: number = 0;
  colliders: Record<string, Array<Collider> | undefined> = {};

  setting: Setting = new Setting();

  srv: Server;
  srvConnected: boolean = false;
  peers: Record<string, Peer> = {};
  networkEvents: Array<NetworkEvent> = [];
  messages: Record<number, Array<Message> | undefined> = {};

  constructor(gl: WebGL2RenderingContext, srv: Server) {
    this.gl = gl;
    this.srv = srv;

    this.camera = new Camera(this);
    this.controller = new Controller(this);
    this.uiView = new UIView(this);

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
      this.controller.update(this);

      update(this);

      this.networkEvents = [];
      this.messages = {};

      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }

  registerCollider(collider: Collider) {
    this.colliders[collider.target.constructor.name] ||= [];
    this.colliders[collider.target.constructor.name]?.push(collider);
  }

  unregisterCollider(collider: Collider) {
    this.colliders[collider.target.constructor.name] = (this.colliders[collider.target.constructor.name] ?? []).filter((c) => {
      return c !== collider;
    });;
  }

  queryrColliders(targetClass: new (...args: any[]) => any) {
    return this.colliders[targetClass.name] ?? [];
  }

  unicast(id: string, data: ArrayBuffer) {
    if (this.peers[id]) {
      this.peers[id].sendBinary(data);
    }
  }

  broadcast(data: ArrayBuffer) {
    for (const id in this.peers) {
      this.peers[id].sendBinary(data);
    }
  }

  queryMessages(type: number) {
    return this.messages[type] ?? [];
  }

  onServerConnectedPeer(_: Server, peer: Peer) {
    peer.addObserver(this);
    this.peers[peer.id] = peer;
    this.networkEvents.push({type: "PeerConnected", data: peer});
  }

  onServerDisonnectedPeer(_: Server, peer: Peer) {
    peer.removeObserver(this);
    delete this.peers[peer.id];
    this.networkEvents.push({type: "PeerDisconnected", data: peer});
  }

  onServerConnected(_: Server) {
    this.srvConnected = true;
    this.networkEvents.push({type: "ServerConnected"});

    this.srv.send({
      type: "enter",
      user_info: {
        nickname: this.setting.nickname,
      },
    });
  }

  onServerDisonnected(_: Server) {
    this.srvConnected = false;
    this.networkEvents.push({type: "ServerDisconnected"});
  }

  onPeerMessage(peer: Peer, data: object) {
    if (data instanceof ArrayBuffer) {
      const view = new DataView(data);
      const type = view.getUint8(0);

      this.messages[type] ||= [];
      this.messages[type].push({type, peer, data: data.slice(1)});
    }
  }
}
