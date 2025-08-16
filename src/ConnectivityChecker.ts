import Peer from "./Peer";

type Callback = (ok: boolean) => void;

export default class ConnectivityChecker {
  pc: RTCPeerConnection | null = null;
  dc: RTCDataChannel | null = null;
  timeout: number | null = null;
  hasSTUNCandidate: boolean = false;
  callback: Callback | null = null;

  check(callback: (ok: boolean) => void, timeout: number = 0) {
    this.cleanup();
    this.callback = callback;

    this.pc = new RTCPeerConnection({ iceServers: [{ urls: Peer.stunURL }] });
    this.pc.onicecandidate = this.onIceCandidate.bind(this);
    this.pc.onicegatheringstatechange = this.onIceGatheringStateChange.bind(this);
    this.pc.onicecandidateerror = this.onIceCandidateError.bind(this);

    this.dc = this.pc.createDataChannel("RTCDataChannel");
    
    this.pc.createOffer().then((desc) => {
      this.pc?.setLocalDescription(desc);
    }).catch((e) => {
      this.debugLog("createOffer().catch()", e);

      this.callback?.(false);
      this.cleanup();
    });

    if (timeout) {
      this.timeout = setTimeout(this.onTimeout.bind(this), timeout)
    }
  }

  onIceCandidate(e: RTCPeerConnectionIceEvent) {
    this.debugLog("onicecandidate", e);

    if (e.candidate) { // possibly null at first
      if (e.candidate.type == "srflx") {
        this.hasSTUNCandidate = true;
      }
    }
  }

  onIceGatheringStateChange(e: Event) {
    this.debugLog("onicegatheringstatechange", e);

    if (this.pc?.iceGatheringState == "complete") {
      this.callback?.(this.hasSTUNCandidate);
      this.cleanup();
    }
  }

  onIceCandidateError(e: RTCPeerConnectionIceErrorEvent) {
    this.debugLog("onicecandidateerror", e);
  };

  onTimeout() {
    this.callback?.(false);
    this.cleanup();
  }

  cleanup() {
    this.hasSTUNCandidate = false;
    this.callback = null;

    if (this.pc) {
      this.pc.onicecandidate = null;
      this.pc.onicegatheringstatechange = null;
      this.pc.onicecandidateerror = null;
      this.pc.close();
      this.pc = null;
    }

    if (this.dc) {
      this.dc.close();
      this.dc = null;
    }

    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }
  }

  private debugLog(...args: any[]) {
    if ((window as any).DEBUG_PEER) {
      console.debug("PEER: ", ...args);
    }
  }
}
