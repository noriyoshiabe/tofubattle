import Server from './Server';
import type { ServerObserver } from './Server';
import Peer from './Peer';
import type { PeerObserver } from './Peer';

export default class CommTest implements ServerObserver, PeerObserver {
  srv: Server;
  peers: Array<Peer> = [];

  constructor(srv: Server) {
    this.srv = srv;
    (window as any).commTest = this;

    if (import.meta.env.VITE_DEBUG_SERVER) {
      (window as any).DEBUG_SERVER = true;
    }

    if (import.meta.env.VITE_DEBUG_PEER) {
      (window as any).DEBUG_PEER = true;
    }
  }

  onServerConnectedPeer(_: Server, peer: Peer) {
    console.log("CommTest: onServerConnectedPeer", peer);
    peer.addObserver(this);
  }

  onServerDisonnectedPeer(_: Server, peer: Peer) {
    console.log("CommTest: onServerDisonnectedPeer", peer);
    peer.removeObserver(this);
  }

  onServerConnected(_: Server) {
    console.log("CommTest: onServerConnected");
  }

  onServerDisonnected(_: Server) {
    console.log("CommTest: onServerDisonnected");
  }

  onPeerConnected(peer: Peer) {
    console.log("CommTest: onPeerConnected", peer);
    this.peers.push(peer);
  }

  onPeerDisconnected(peer: Peer) {
    console.log("CommTest: onPeerDisconnected", peer);
    this.peers = this.peers.filter((p) => p !== peer);
  }

  onPeerMessage(peer: Peer, data: object) {
    console.log("CommTest: onPeerMessage", peer, data);
  }
}
