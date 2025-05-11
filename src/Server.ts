const IDLE_COMMUNICATION_INTERVAL = 5000;
const RECONNECT_INTERVAL = 5000;

export default class Server {
  _socket: WebSocket | null = null;
  _idle: number | null = null;
  _idleCount: number = 0;
  _state: "disconnected" | "connecting" | "connected" = "disconnected";
  _reconnect: number | null = null;

  connect() {
    this.debugLog("connect.");

    this.disposeSocket();
    this.stopIdlePing();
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

    this.stopIdlePing();
    this.stopReconnect();
  }

  send(data: any = {}): boolean {
    this.debugLog("send. ", data);

    if (this._state != "connected") {
      this.debugLog("unexpected state for send. ", this._state);
      return false;
    }

    this.socket.send(JSON.stringify(data));
    return true;
  }

  private get socket(): WebSocket {
    return this._socket ||= new WebSocket("ws://localhost:8080/ws");
  }

  private disposeSocket() {
    if (this._socket) {
      this._socket.onopen = null;
      this._socket.onmessage = null;
      this._socket.onerror = null;
      this._socket.onclose = null;
      this._socket.close();
      this._socket = null;
    }
  }

  private startIdlePing() {
    this.stopIdlePing();

    this._idle = setInterval(this.idlePing.bind(this), IDLE_COMMUNICATION_INTERVAL);
    this._idleCount = 0;
  }

  private stopIdlePing() {
    if (this._idle) {
      clearInterval(this._idle);
      this._idle = null;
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

    this.send({type: "enter"});

    this._state = "connected";
    this.startIdlePing();
  }

  private onWebSocketClose(e: Event) {
    this.debugLog("onWebSocketClose. ", e);

    this.disposeSocket();

    if (this._state == "connected") {
      this.connect();
    }
  }

  private onWebSocketMessage(e: MessageEvent) {
    var message = JSON.parse(e.data);
    this.debugLog("onWebSocketMessage. ", message, e);

    switch (message.type) {
    case "enter":
      break
    case "pong":
      --this._idleCount;
      break;
    }
  }

  private onWebSocketError(e: Event) {
    this.debugLog("onWebSocketError. ", e);

    console.error(e)
  }

  private idlePing() {
    this.debugLog("idlePing.");

    if (3 < this._idleCount) {
      this.connect();
    } else {
      this.send({type: "ping"})
      ++this._idleCount;
    }
  }

  private debugLog(...args: any[]) {
    if ((window as any).DEBUG_SERVER) {
      args.unshift("DEBUG_SERVER: ");
      console.debug(...args);
    }
  }
}
