import Server from "./Server";

export interface PeerObserver {
  onPeerConnected?(peer: Peer): void;
  onPeerDisconnected?(peer: Peer): void;
  onPeerConnectFailed?(peer: Peer): void;
  onPeerMessage?(peer: Peer, data: object): void;
};

if (import.meta.env.VITE_DEBUG_PEER) {
  (window as any).DEBUG_PEER = true;
}

// Connects only through TURN, to try the relay from a network where direct
// connections would work.
if (import.meta.env.VITE_DEBUG_RELAY_ONLY) {
  (window as any).DEBUG_RELAY_ONLY = true;
}

export default class Peer {
  id: string;
  server: Server;
  _peer: RTCPeerConnection;
  _dataChannel?: RTCDataChannel;
  _observers: Array<PeerObserver> = [];
  _connected: boolean = false;

  constructor(id: string, server: Server) {
    this.id = id;
    this.server = server;

    this._peer = new RTCPeerConnection({
      iceServers: server.iceServers,
      iceTransportPolicy: (window as any).DEBUG_RELAY_ONLY ? "relay" : "all",
    });
    this._peer.onconnectionstatechange = this.onConnectionStateChange.bind(this);
    this._peer.ondatachannel = this.onDataChannel.bind(this);
    this._peer.onicecandidate = this.onIceCandidate.bind(this);
    this._peer.onicecandidateerror = this.onIceCandidateError.bind(this);
    this._peer.oniceconnectionstatechange = this.onIceConnectionStateChange.bind(this);
    this._peer.onicegatheringstatechange = this.onIceGatheringStateChange.bind(this);
    this._peer.onsignalingstatechange = this.onSignalingStateChange.bind(this);
  }

  addObserver(ob: PeerObserver) {
    this._observers.push(ob);
  }

  removeObserver(ob: PeerObserver) {
    this._observers = this._observers.filter((o) => o !== ob);
  }

  get connected() {
    return this._connected;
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

  setDataChannel(dataChannel: RTCDataChannel) {
    this.debugLog("setDataChannel. ", dataChannel);

    this._dataChannel = dataChannel;
    this._dataChannel.onopen = this.onDataChannelOpen.bind(this);
    this._dataChannel.onmessage = this.onDataChannelMessage.bind(this);
    this._dataChannel.onclose = this.onDataChannelClose.bind(this);
    this._dataChannel.onerror = this.onDataChannelError.bind(this);
  }

  close() {
    this.debugLog("close.");

    if (this._dataChannel) {
      this._dataChannel.onopen = null;
      this._dataChannel.onmessage = null;
      this._dataChannel.onclose = null;
      this._dataChannel.onerror = null;
      this._dataChannel.close();
    }

    this._peer.onconnectionstatechange = null;
    this._peer.ondatachannel = null;
    this._peer.onicecandidate = null;
    this._peer.onicecandidateerror = null;
    this._peer.oniceconnectionstatechange = null;
    this._peer.onicegatheringstatechange = null;
    this._peer.onsignalingstatechange = null;
    this._peer.close();
  }

  sendText(data: string) {
    this.debugLogMessage("TX", data);

    if (this._dataChannel?.readyState == "open") {
      this._dataChannel.send(data);
    }
  }

  sendBinary(data: ArrayBuffer) {
    this.debugLogMessage("TX", data);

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

  onConnectionStateChange(e: Event) {
    this.debugLog("onConnectionStateChange. " + this._peer.connectionState, e);
  }

  onDataChannel(e: RTCDataChannelEvent) {
    this.debugLog("onDataChannel. ", e);

    this.setDataChannel(e.channel);
  }

  onIceCandidate(e: RTCPeerConnectionIceEvent) {
    this.debugLog("onIceCandidate. ", e);

    if (e.candidate) { // possibly null at first
      this.server.send({type: "candidate", candidate: e.candidate, to: this.id});
    }
  }

  onIceCandidateError(e: RTCPeerConnectionIceErrorEvent) {
    this.debugLog("onIceCandidateError. ", e);
  }

  onIceConnectionStateChange(e: Event) {
    this.debugLog("onIceConnectionStateChange. " + this._peer.iceConnectionState, this._connected, e);

    switch (this._peer.iceConnectionState) {
    case "disconnected":
      this._observers.forEach((o) => o.onPeerDisconnected?.(this));
      this.close();
      break;
    case "failed":
      if (!this._connected) {
        this._observers.forEach((o) => o.onPeerConnectFailed?.(this));
      }
      this.close();
      break;
    }
  }

  onIceGatheringStateChange(e: Event) {
    this.debugLog("onIceGatheringStateChange. " + this._peer.iceGatheringState, e);
  }

  onSignalingStateChange(e: Event) {
    this.debugLog("onSignalingStateChange. " + this._peer.signalingState, e);
  }

  onDataChannelOpen(e: Event){
    this.debugLog("onDataChannelOpen. ", e);

    if (this._dataChannel?.readyState == "open") {
      this._connected = true;
      this._observers.forEach((o) => o.onPeerConnected?.(this));
    }
  }

  onDataChannelClose(e: Event){
    this.debugLog("onDataChannelClose. ", e);
  }

  onDataChannelMessage(e: MessageEvent){
    this.debugLogMessage("RX", e.data);

    this._observers.forEach((o) => o.onPeerMessage?.(this, e.data));
  }

  onDataChannelError(e: RTCErrorEvent) {
    this.debugLog("onDataChannelError. ", e);

    console.error(e);
  }

  private debugLog(...args: any[]) {
    Peer.debugLog(...args);
  }

  private static debugLog(...args: any[]) {
    if ((window as any).DEBUG_PEER) {
      console.debug("PEER: ", ...args);
    }
  }

  private debugLogMessage(type: string, data: any) {
    Peer.debugLogMessage(type, data);
  }

  private static debugLogMessage(type: string, data: any) {
    if ((window as any).DEBUG_PEER_MESSAGE) {
      if (data instanceof ArrayBuffer) {
        console.debug(type + ": " + [...new Uint8Array(data)].map(x => x.toString(16).toUpperCase().padStart(2, "0")).join(" "));
      } else if (data instanceof String) {
        console.debug(type + ": " + data);
      }
    }
  }
}
