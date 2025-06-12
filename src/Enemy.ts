import Engine from "./Engine";
import Model from "./Model";
import Tofu, { State2Number, Number2State } from "./Tofu";
import Peer from "./Peer";
import Player from "./Player";
import Server from "./Server";
import type { ServerObserver, Message } from "./Server";
import { PacketType, StatusPacket, ProfilePacket, StatusInquiryPacket, ProfileInquiryPacket, CollideVPacket, DamagePacket } from './Packet';

export class Enemies extends Model implements ServerObserver {
  srv: Server;
  enemies: Record<string, Enemy | undefined> = {};

  constructor(ge: Engine, srv: Server) {
    super(ge);
    this.srv = srv;
    this.srv.addObserver(this);
  }

  destroy() {
    this.srv.removeObserver(this);
  }

  onServerConnectedPeer(_: Server, peer: Peer) {
    this.enemies[peer.id]?.destroy();
    this.enemies[peer.id] = new Enemy(this.ge, this.srv, peer.id);
  }

  onServerDisonnectedPeer(_: Server, peer: Peer) {
    this.enemies[peer.id]?.destroy();
    delete this.enemies[peer.id];
  }

  onServerPeerMessage(_: Server, peer: Peer, message: Message) {
    const enemy = this.enemies[peer.id];
    if (!enemy) {
      return;
    }

    switch (message.type) {
    case PacketType.Status:
      enemy.statusMessage = message;
      break;
    case PacketType.Damage:
      enemy.damageMessage = message;
      break;
    case PacketType.Profile:
      enemy.profileMessage = message;
      break;
    }
  }

  update(_: Engine) {
  }
}

export default class Enemy extends Tofu {
  srv: Server;
  id: string;
  statusMessage: Message | null = null; 
  damageMessage: Message | null = null; 
  statusReceived: boolean = false;
  statusInquiriedAt: number = 0;
  profileMessage: Message | null = null; 
  profileReceived: boolean = false;
  profileInquiriedAt: number = 0;

  constructor(ge: Engine, srv: Server, id: string) {
    super(ge);
    this.srv = srv;

    this.id = id;
    this.ge.appendModel(this);
  }

  update(ge: Engine) {
    super.update(ge);

    if (this.statusMessage) {
      this.statusReceived = true;

      const [matrix, life, stateNumber] = StatusPacket.decode(this.statusMessage.data);
      this.modelMatrix = matrix;
      this.life = life;

      if (State2Number[this.state] != stateNumber) {
        this.state = Number2State[stateNumber];
        this.stateChangedAt = ge.now;
      }

      this.statusMessage = null;
    }

    if (this.damageMessage) {
      const damage = DamagePacket.decode(this.damageMessage.data)
      this.damageDisplay.value = damage;
      this.damage = damage;
      this.damageMessage = null
    }

    if (!this.statusReceived) {
      if (200 < ge.now - this.statusInquiriedAt) {
        this.srv.unicast(this.id, StatusInquiryPacket.encode());
        this.statusInquiriedAt = ge.now;
      }
    }

    if (this.profileMessage) {
      this.profileReceived = true;
      const profile = ProfilePacket.decode(this.profileMessage.data);
      this.info.nickname = profile.nickname;
      this.hue = profile.hue;
      this.profileMessage = null;
    }

    if (!this.profileReceived) {
      if (200 < ge.now - this.profileInquiriedAt) {
        this.srv.unicast(this.id, ProfileInquiryPacket.encode());
        this.profileInquiriedAt = ge.now;
      }
    }

    if (!this.ready) {
      if (this.statusReceived && this.profileReceived) {
        this.ready = true;
      }
    }

    this.collider.transform = this.modelMatrix;

    if (this.ready && this.state != "dead") {
      const playerColliders = this.ge.queryrColliders(Player);
      for (const pc of playerColliders) {
        const player = (pc.target as Player);
        const collided = player.ready && player.state != "dead" && this.collider.collideTo(pc);
        if (collided) {
          player.collide(this.position)
          const oppositeV = player.collideV.clone().rotateY([0, 0, 0], 180 + Math.random() * 30 - 15);
          this.srv.unicast(this.id, CollideVPacket.encode(oppositeV));
        }
      }
    }
  }

  destroy() {
    this.ge.unregisterCollider(this.collider);
    this.ge.removeModel(this);
    this.info.destroy();
    this.damageDisplay.destroy();
  }
}
