import Peer from "./Peer";
import type { PeerObserver } from "./Peer";
import { PacketType, InitialConfirmationPacket } from "./Packet";
import Setting from "./Setting";
import type { SettingAttribute, SettingObserver } from "./Setting";
import Config from "./Config";
import Session from "./Session";

const RECONNECT_INTERVAL = 5000;
const PING_INTERVAL = 30000;
// The TURN credentials in the ICE servers last an hour.
const ICE_SERVERS_REFRESH_INTERVAL = 30 * 60 * 1000;

export type Client = {
  id: string;
  user_info: {
    nickname: string;
  };
};

export type APIRoomResponse = {
  id: string;
  stage_id: string | null;
  clients: Client[];
  no_vacancy: boolean;
  forbidden: boolean;
};

export type ServerRoomResponse = {
  type: string;
  room: {
    id: string;
    stage_id: string;
    clients: Client[];
  }
};

export type ServerTimeResponse = {
  type: string;
  client_time: number;
  server_time: number;
};

export type ServerMatchResponse = {
  type: string;
  room_id: string;
};

export type Message = {
  type: number;
  data: ArrayBuffer;
};

export interface ServerObserver {
  onServerConnected?(server: Server): void;
  onServerDisonnected?(server: Server): void;
  onServerCreatedPeer?(server: Server, peer: Peer): void;
  onServerConnectedPeer?(server: Server, peer: Peer): void;
  onServerDisonnectedPeer?(server: Server, peer: Peer): void;
  onServerAbortConnectedToPeer?(server: Server, peer: Peer): void;
  onServerPeerMessage?(server: Server, peer: Peer, message: Message): void;
  onServerPeerConnectionsConfirmed?(server: Server, confirmedAll: boolean): void;
  onServerStageIdMismathed?(server: Server, stageId: string): void;
  onServerTimeOffset?(server: Server, offset: number): void;
  onServerMatchWaitingResponse?(server: Server): void;
  onServerMatchResponse?(server: Server, roomId: string): void;
  onServerMatchFinishResponse?(server: Server): void;
  onServerNoVacancyResponse?(server: Server): void;
  onServerForbiddenResponse?(server: Server): void;
};

if (import.meta.env.VITE_DEBUG_SERVER) {
  (window as any).DEBUG_SERVER = true;
}

export default class Server implements PeerObserver, SettingObserver {
  id: string;
  roomId: string = "";
  stageId: string = "";

  _socket: WebSocket | null = null;
  _state: "disconnected" | "connecting" | "connected" = "disconnected";
  _reconnect: number | null = null;
  _ping: number | null = null;
  _peers: Record<string, Peer | undefined> = {};
  _observers: Array<ServerObserver> = [];
  _peerRecconectTimers: Record<string, number> = {};
  _iceServersRefresh: number | null = null;

  iceServers: RTCIceServer[] = [];

  unconfirmedPeerIds: Set<string> = new Set();
  connectingToPeers: boolean = false;
  confirmPeerConnectionTimer: number | null = null;

  setting: Setting;
  config: Config;

  constructor(setting: Setting, config: Config) {
    this.id = Session.clientId;

    this.onVisibilityChange = this.onVisibilityChange.bind(this)
    document.addEventListener("visibilitychange", this.onVisibilityChange);

    this.setting = setting;
    this.setting.addObserver(this);

    this.config = config;
  }

  destroy() {
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.setting.removeObserver(this);
  }

  addObserver(ob: ServerObserver) {
    this._observers.push(ob);
  }

  removeObserver(ob: ServerObserver) {
    this._observers = this._observers.filter((o) => o !== ob);
  }

  apiRequest(url: string): Promise<any> {
    return fetch(this.apiURL + url).then((r) => r.json());
  }

  connect() {
    this.debugLog("connect.");

    this.disposeSocket();
    this.stopReconnect();
    this.stopPing();
    this.startIceServersRefresh();

    this.socket.onopen = this.onWebSocketOpen.bind(this);
    this.socket.onmessage = this.onWebSocketMessage.bind(this);
    this.socket.onerror = this.onWebSocketError.bind(this);
    this.socket.onclose = this.onWebSocketClose.bind(this);

    this._state = "connecting";
    this.startReconnect();
  }

  ping() {
    this.send({ type: "ping" });
  }

  disconnect() {
    this.debugLog("disconnect.");

    this.disposeSocket();
    this._state = "disconnected";

    this.stopReconnect();
    this.stopPing();
    this.stopIceServersRefresh();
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

  recconectPeer(peer: Peer) {
    if (this._state == "connected") {
      if (this.id < peer.id) {
        this.send({type: "reconnect", to: peer.id});
      } else {
        // To avoid sending reconnect message each other, delay the timing on the peer with larger client ID.

        this._peerRecconectTimers[peer.id] && clearTimeout(this._peerRecconectTimers[peer.id]);
        this._peerRecconectTimers[peer.id] = setTimeout(() => {
          this.send({type: "reconnect", to: peer.id});
          delete this._peerRecconectTimers[peer.id];
        }, 3000);
      }
    }
  }

  send(data: object = {}): boolean {
    const messsage = {...data, from: this.id, room_id: this.roomId};
    this.debugLog("send. ", messsage);

    if (this._state != "connected") {
      this.debugLog("unexpected state for send. ", this._state);
      return false;
    }

    try {
      this.socket.send(JSON.stringify(messsage));
    } catch (e) {
      console.error(e);
      return false;
    }

    return true;
  }

  sendEnterMessage(option: { matching: boolean } = { matching: false }) {
    this.connectingToPeers = true;
    this.send({ type: "enter", stage_id: this.stageId, matching: option.matching });
  }

  sendMatchMessage() {
    this.send({ type: "match", stage_id: this.stageId });
  }

  sendLeaveMessage() {
    this.roomId && this.send({type: "leave"});
  }

  private get socket(): WebSocket {
    const scheme = location.protocol == "https:" ? "wss" : "ws";
    return this._socket ||= new WebSocket(`${scheme}://${this.apiHost}/ws`);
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

  private startPing() {
    this.stopPing();

    this._ping = setInterval(this.ping.bind(this), PING_INTERVAL);
  }

  private stopPing() {
    if (this._ping) {
      clearInterval(this._ping);
      this._ping = null;
    }
  }

  private startIceServersRefresh() {
    this.stopIceServersRefresh();

    this.refreshIceServers();
    this._iceServersRefresh = setInterval(this.refreshIceServers.bind(this), ICE_SERVERS_REFRESH_INTERVAL);
  }

  private stopIceServersRefresh() {
    if (this._iceServersRefresh) {
      clearInterval(this._iceServersRefresh);
      this._iceServersRefresh = null;
    }
  }

  private refreshIceServers() {
    this.apiRequest("/api/ice-servers").then((res) => {
      this.iceServers = res.iceServers;
    }).catch((e) => {
      this.debugLog("refreshIceServers. ", e);
    });
  }

  private onWebSocketOpen(e: Event) {
    this.debugLog("onWebSocketOpen.", e);

    this.stopReconnect();
    this._state = "connected";

    this.send({ type: "identify", device_id: Session.deviceId, user_info: { nickname: Setting.limitNickname(this.setting.nickname) } });
    this.send({ type: "time", client_time: performance.timeOrigin + performance.now() });

    if (import.meta.env.VITE_ENABLE_CONFIG) {
      this.send({ type: "config" });
    }

    this._observers.forEach((o) => o.onServerConnected?.(this));

    this.startPing();
  }

  private onWebSocketClose(e: Event) {
    this.debugLog("onWebSocketClose. ", e);

    this.disposeSocket();
    this.stopPing();

    if (this._state == "connected") {
      setTimeout(() => this.connect(), RECONNECT_INTERVAL);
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
        this._observers.forEach((o) => o.onServerCreatedPeer?.(this, peer));

        if (this._peerRecconectTimers[message.from]) {
          clearTimeout(this._peerRecconectTimers[message.from]);
          delete this._peerRecconectTimers[message.from];
        }
        break;
      }
    case "offer":
      {
        const oldPeer = this._peers[message.from];
        if (oldPeer) {
          oldPeer.removeObserver(this);
          oldPeer.close();
          this._observers.forEach((o) => o.onServerDisonnectedPeer?.(this, oldPeer));
        }

        const peer = new Peer(message.from, this);
        peer.addObserver(this);
        peer.sendAnswer(message.description);
        this._peers[peer.id] = peer;
        this._observers.forEach((o) => o.onServerCreatedPeer?.(this, peer));
        break;
      }
    case "room":
      {
        const response = message as ServerRoomResponse;
        if (this.stageId != response.room.stage_id) {
          this._observers.forEach((o) => o.onServerStageIdMismathed?.(this, response.room.stage_id));
        }

        this.unconfirmedPeerIds = new Set(response.room.clients.map((c) => c.id));

        if (!this.unconfirmedPeerIds.size) {
          this._observers.forEach((o) => o.onServerPeerConnectionsConfirmed?.(this, true));
        } else {
          this.confirmPeerConnectionTimer = setTimeout(() => {
            this.unconfirmedPeerIds = new Set();
            this._observers.forEach((o) => o.onServerPeerConnectionsConfirmed?.(this, false));
            this.confirmPeerConnectionTimer = null;
            this.connectingToPeers = false;
          }, 5000);
        }
      }
      break;
    case "config":
      if (import.meta.env.VITE_ENABLE_CONFIG) {
        Object.assign(this.config, message.config);
      }
      break;
    case "time":
      {
        const response = message as ServerTimeResponse;
        const currentTime = performance.timeOrigin + performance.now();
        const serverTime = response.server_time + Math.round((currentTime - response.client_time) / 2);
        const offset = serverTime - currentTime;
        this._observers.forEach((o) => o.onServerTimeOffset?.(this, offset));
      }
      break;
    case "leave":
      {
        const oldPeer = this._peers[message.from];
        if (oldPeer) {
          oldPeer.removeObserver(this);
          oldPeer.close();
          if (oldPeer.connected) {
            this._observers.forEach((o) => o.onServerDisonnectedPeer?.(this, oldPeer));
          } else {
            this._observers.forEach((o) => o.onServerAbortConnectedToPeer?.(this, oldPeer));
          }
        }
        delete this._peers[message.from];
      }
      break;
    case "match_waiting":
      this._observers.forEach((o) => o.onServerMatchWaitingResponse?.(this));
      break;
    case "match":
      {
        const response = message as ServerMatchResponse;
        this._observers.forEach((o) => o.onServerMatchResponse?.(this, response.room_id));
      }
      break;
    case "match_finish":
      this._observers.forEach((o) => o.onServerMatchFinishResponse?.(this));
      break;
    case "no_vacancy":
      this._observers.forEach((o) => o.onServerNoVacancyResponse?.(this));
      break;
    case "forbidden":
      this._observers.forEach((o) => o.onServerForbiddenResponse?.(this));
      break;
    case "pong":
      this.debugLog("Receive pong.");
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
      console.debug("SERVER: " + JSON.stringify(args));
    }
  }

  onPeerConnected(peer: Peer) {
    this.unicast(peer.id, InitialConfirmationPacket.encode());
    this._observers.forEach((o) => o.onServerConnectedPeer?.(this, peer));
  }

  onPeerDisconnected(peer: Peer) {
    peer.removeObserver(this);
    delete this._peers[peer.id];
    this._observers.forEach((o) => o.onServerDisonnectedPeer?.(this, peer));
    this.recconectPeer(peer);
  }

  onPeerConnectFailed(peer: Peer) {
    peer.removeObserver(this);
    delete this._peers[peer.id];
    this.recconectPeer(peer);
  }

  onPeerMessage(peer: Peer, data: object) {
    if (data instanceof ArrayBuffer) {
      const view = new DataView(data);
      const type = view.getUint8(0);
      const message = {type, data: data.slice(1)};
      this._observers.forEach((o) => o.onServerPeerMessage?.(this, peer, message));

      if (type == PacketType.InitialConfirmation) {
        if (this.connectingToPeers) {
          this.unconfirmedPeerIds.delete(peer.id);

          if (!this.unconfirmedPeerIds.size) {
            this.connectingToPeers = false;
            this._observers.forEach((o) => o.onServerPeerConnectionsConfirmed?.(this, true));

            if (this.confirmPeerConnectionTimer) {
              clearTimeout(this.confirmPeerConnectionTimer);
              this.confirmPeerConnectionTimer = null;
            }
          }
        }
      }
    }
  }

  unicast(id: string, data: ArrayBuffer) {
    if (this._peers[id]) {
      this._peers[id]?.sendBinary(data);
    }
  }

  broadcast(data: ArrayBuffer) {
    for (const id in this._peers) {
      this._peers[id]?.sendBinary(data);
    }
  }

  onVisibilityChange() {
    switch (document.visibilityState) {
    case "visible":
      this.connect();
      break;
    case "hidden":
      this.sendLeaveMessage();
      this.disconnectPeers();
      this.disconnect();
      break;
    }
  }

  onSettingChange(setting: Setting, attribute: SettingAttribute) {
    switch (attribute) {
    case "nickname":
      this.send({ type: "user_info", user_info: { nickname: Setting.limitNickname(setting.nickname) } });
      break;
    }
  }

  static get apiHost() {
    return import.meta.env.VITE_API_HOST;
  }

  get apiHost() {
    return Server.apiHost;
  }

  static get apiURL() {
    return location.protocol + "//" + import.meta.env.VITE_API_HOST;
  }

  get apiURL() {
    return Server.apiURL;
  }
}
