import Server from "./Server";

export interface PeerObserver {
  onPeerConnected?(peer: Peer): void;
  onPeerDisconnected?(peer: Peer): void;
  onPeerMessage?(peer: Peer, data: object): void;
};

export default class Peer {
  id: string;
  server: Server;
  _peer: RTCPeerConnection;
  _dataChannel?: RTCDataChannel;
  _observers: Array<PeerObserver> = [];

  constructor(id: string, server: Server) {
    this.id = id;
    this.server = server;

    this._peer = new RTCPeerConnection({iceServers: [{urls: "stun:stun.l.google.com:19302"}]});
    this._peer.onicecandidate = this.onIceCandidate.bind(this);
    this._peer.oniceconnectionstatechange = this.onIceConnectionStateChange.bind(this);
    this._peer.ondatachannel = this.onDataChannel.bind(this);
  }

  addObserver(ob: PeerObserver) {
    this._observers.push(ob);
  }

  removeObserver(ob: PeerObserver) {
    this._observers = this._observers.filter((o) => o !== ob);
  }

  async sendOffer() {
    this.debugLog("sendOffer.");

    this.setDataChannel(this._peer.createDataChannel("RTCDataChannel"));

    try {
      const localDescription = await this._peer.createOffer();
      await this._peer.setLocalDescription(localDescription);

      this.server.send({type: "offer", description: localDescription, to: this.id});
    } catch (e) {
      console.error(e);
    }
  }

  async sendAnswer(offer: RTCSessionDescriptionInit) {
    this.debugLog("sendAnswer.", offer);

    try {
      const remoteDescription = new RTCSessionDescription(offer);
      await this._peer.setRemoteDescription(remoteDescription);
    
      const localDescription = await this._peer.createAnswer();
      await this._peer.setLocalDescription(localDescription);

      this.server.send({type: "answer", description: localDescription, to: this.id});
    } catch (e) {
      console.error(e);
    }
  }

  close() {
    this.debugLog("close.");

    if (this._peer.iceConnectionState != "closed") {
      this._peer.close();
    }
  }

  sendText(data: string) {
    this.debugLog("sendText. ", data);

    if (this._dataChannel?.readyState == "open") {
      this._dataChannel.send(data);
    }
  }

  sendBinary(data: ArrayBuffer) {
    this.debugLog("sendBinary. ", data);

    if (this._dataChannel?.readyState == "open") {
      this._dataChannel.send(data);
    }
  }

  onReceiveServerMessage(message: any) {
    this.debugLog("onReceiveServerMessage. ", message);

    switch (message.type) {
    case "answer":
      var description = new RTCSessionDescription(message.description);
      this._peer.setRemoteDescription(description);
      break;
    case "candidate":
      var candidate = new RTCIceCandidate(message.candidate);
      this._peer.addIceCandidate(candidate);
      break;
    }
  }

  onDataChannel(e: RTCDataChannelEvent) {
    this.debugLog("onDataChannel. ", e);

    this.setDataChannel(e.channel);
  }

  setDataChannel(dataChannel: RTCDataChannel) {
    this.debugLog("setDataChannel. ", dataChannel);

    dataChannel.onopen = (_: Event) => {
      if (dataChannel.readyState == "open") {
        this._observers.forEach((o) => o.onPeerConnected?.(this));
      }
    };

    dataChannel.onmessage = (e: MessageEvent) => {
      this._observers.forEach((o) => o.onPeerMessage?.(this, e.data));
    };

    dataChannel.onclose = (_: Event) => {
      this.close();
      this._observers.forEach((o) => o.onPeerDisconnected?.(this));
    };

    dataChannel.onerror = this.onError.bind(this);

    this._dataChannel = dataChannel;
  }

  onIceCandidate(e: RTCPeerConnectionIceEvent) {
    this.debugLog("onIceCandidate. ", e);

    if (e.candidate) { // possibly null at first
      this.server.send({type: "candidate", candidate: e.candidate, to: this.id});
    }
  }

  onIceConnectionStateChange(e: Event) {
    this.debugLog("onIceConnectionStateChange. ", e);

    if (this._peer.iceConnectionState == "disconnected") {
      this._observers.forEach((o) => o.onPeerDisconnected?.(this));
    }
  }

  onError(e: RTCErrorEvent) {
    this.debugLog("onError. ", e);

    console.error(e);
  }

  private debugLog(...args: any[]) {
    if ((window as any).DEBUG_PEER) {
      args.unshift("DEBUG_PEER: ");
      console.debug(...args);
    }
  }
}
