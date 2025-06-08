import { ulid } from "ulid";
import Peer from "./Peer";
import type { PeerObserver } from "./Peer";
import CommTest from './CommTest';
import type { State } from './Router';

const RECONNECT_INTERVAL = 5000;

export type ServerResponse = {
  type: string;
};

export interface ServerObserver {
  onServerConnectedPeer?(server: Server, peer: Peer): void;
  onServerDisonnectedPeer?(server: Server, peer: Peer): void;
  onServerConnected?(server: Server): void;
  onServerDisonnected?(server: Server): void;
  onServerResponse?(server: Server, response: ServerResponse): void;
};

export default class Server implements PeerObserver {
  id: string;
  roomId: string

  _socket: WebSocket | null = null;
  _state: "disconnected" | "connecting" | "connected" = "disconnected";
  _reconnect: number | null = null;
  _peers: Record<string, Peer | undefined> = {};
  _observers: Array<ServerObserver> = [];

  constructor() {
    let id = this.idStorage.getItem("id");
    if (!id) {
      id = ulid();
      this.idStorage.setItem("id", id);
    }
    this.id = id;

    if (import.meta.env.VITE_COMM_TEST) {
      this.addObserver(new CommTest(this));
    }

    if (location.hash.match(/^#.*/)) {
      this.roomId = location.hash.substring(1);
    } else {
      if (import.meta.env.VITE_REDIRECT_ROOM_ID) {
        this.roomId = import.meta.env.VITE_REDIRECT_ROOM_ID;
      } else {
        this.roomId = ulid();
      }
      const pathname = location.pathname + "#" + this.roomId;
      const state: State = { href: new URL(pathname, document.baseURI).href };
      history.replaceState(state, "", pathname);
    }
  }

  get idStorage() {
    if (import.meta.env.VITE_SAVE_ID_TO_SESSION_STORAGE) {
      return sessionStorage;
    } else {
      return localStorage;
    }
  }

  addObserver(ob: ServerObserver) {
    this._observers.push(ob);
  }

  removeObserver(ob: ServerObserver) {
    this._observers = this._observers.filter((o) => o !== ob);
  }

  connect() {
    this.debugLog("connect.");

    this.disposeSocket();
    this.stopReconnect();

    this.socket.onopen = this.onWebSocketOpen.bind(this);
    this.socket.onmessage = this.onWebSocketMessage.bind(this);
    this.socket.onerror = this.onWebSocketError.bind(this);
    this.socket.onclose = this.onWebSocketClose.bind(this);

    this._state = "connecting";
    this.startReconnect();
  }

  disconnect() {
    this.debugLog("disconnect.");

    this.disposeSocket();
    this._state = "disconnected";

    this.stopReconnect();
  }

  disconnectPeers() {
    for (const key in this._peers) {
      const peer = this._peers[key];
      if (peer) {
        peer.removeObserver(this);
        peer.close();
        this._observers.forEach((o) => o.onServerDisonnectedPeer?.(this, peer));
      }
    }
    this._peers = {};
  }

  send(data: object = {}): boolean {
    const messsage = {...data, from: this.id, room_id: this.roomId};
    this.debugLog("send. ", messsage);

    if (this._state != "connected") {
      this.debugLog("unexpected state for send. ", this._state);
      return false;
    }

    this.socket.send(JSON.stringify(messsage));
    return true;
  }

  private get socket(): WebSocket {
    const port = import.meta.env.MODE == "production" ? "80" : "8080";
    return this._socket ||= new WebSocket(`ws://${location.hostname}:${port}/ws`);
  }

  private disposeSocket() {
    if (this._socket) {
      this._socket.onopen = null;
      this._socket.onmessage = null;
      this._socket.onerror = null;
      this._socket.onclose = null;
      this._socket.close();
      this._socket = null;

      if (this._state == "connected") {
        setTimeout(() => {
          this._observers.forEach((o) => o.onServerDisonnected?.(this));
        });
      }
    }
  }

  private startReconnect() {
    this.stopReconnect();

    this._reconnect = setInterval(this.connect.bind(this), RECONNECT_INTERVAL);
  }

  private stopReconnect() {
    if (this._reconnect) {
      clearInterval(this._reconnect);
      this._reconnect = null;
    }
  }

  private onWebSocketOpen(e: Event) {
    this.debugLog("onWebSocketOpen.", e);

    this.stopReconnect();

    this._state = "connected";
    this._observers.forEach((o) => o.onServerConnected?.(this));
  }

  private onWebSocketClose(e: Event) {
    this.debugLog("onWebSocketClose. ", e);

    this.disposeSocket();

    if (this._state == "connected") {
      this.connect();
    }
  }

  private onWebSocketMessage(e: MessageEvent) {
    const message = JSON.parse(e.data);
    this.debugLog("onWebSocketMessage. ", message, e);

    switch (message.type) {
    case "enter":
    case "reconnect":
      {
        const oldPeer = this._peers[message.from];
        if (oldPeer) {
          oldPeer.removeObserver(this);
          oldPeer.close();
          this._observers.forEach((o) => o.onServerDisonnectedPeer?.(this, oldPeer));
        }

        const peer = new Peer(message.from, this);
        peer.addObserver(this);
        peer.sendOffer();
        this._peers[peer.id] = peer;
        break;
      }
    case "offer":
      {
        const peer = new Peer(message.from, this);
        peer.addObserver(this);
        peer.sendAnswer(message.description);
        this._peers[peer.id] = peer;
        break;
      }
    case "client_ids":
      this._observers.forEach((o) => o.onServerResponse?.(this, message));
      break;
    case "leave":
      {
        const oldPeer = this._peers[message.from];
        if (oldPeer) {
          oldPeer.removeObserver(this);
          oldPeer.close();
          this._observers.forEach((o) => o.onServerDisonnectedPeer?.(this, oldPeer));
        }
        delete this._peers[message.from];
      }
      break;
    }

    const peer = this._peers[message.from];
    if (peer) {
      peer.onReceiveServerMessage(message);
    }
  }

  private onWebSocketError(e: Event) {
    this.debugLog("onWebSocketError. ", e);

    console.error(e)
  }

  private debugLog(...args: any[]) {
    if ((window as any).DEBUG_SERVER) {
      args.unshift("DEBUG_SERVER: ");
      console.debug(...args);
    }
  }

  onPeerConnected(peer: Peer) {
    this._observers.forEach((o) => o.onServerConnectedPeer?.(this, peer));
  }

  onPeerDisconnected(peer: Peer) {
    peer.removeObserver(this);
    delete this._peers[peer.id];
    this._observers.forEach((o) => o.onServerDisonnectedPeer?.(this, peer));
    if (this._state == "connected") {
      this.send({type: "reconnect", to: peer.id});
    }
  }

  onPeerConnectFailed(peer: Peer) {
    peer.removeObserver(this);
    delete this._peers[peer.id];
    if (this._state == "connected") {
      this.send({type: "reconnect", to: peer.id});
    }
  }
}
