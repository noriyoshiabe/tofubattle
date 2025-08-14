import Engine from "./Engine";
import Model from "./Model";
import Tofu, { TofuState } from "./Tofu";
import Peer from "./Peer";
import Player from "./Player";
import Server from "./Server";
import type { ServerObserver, Message } from "./Server";
import { PacketType, StatusPacket, ProfilePacket, StatusInquiryPacket, ProfileInquiryPacket,
  CollideVPacket, DamagePacket, AbilityPacket, AbilityInquiryPacket, KillCountPacket } from "./Packet";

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

  get isNotConnectedToAllEnemies() {
    const enemies = Object.values(this.enemies) as Enemy[];
    return enemies.length && enemies.every((e) => !e.connected);
  }

  get count() {
    return Object.keys(this.enemies).length;
  }

  onServerCreatedPeer(_: Server, peer: Peer) {
    this.enemies[peer.id]?.destroy();
    this.enemies[peer.id] = new Enemy(this.ge, this.srv, peer.id);
  }

  onServerConnectedPeer(_: Server, peer: Peer) {
    if (this.enemies[peer.id]) {
      this.enemies[peer.id]!.connected = peer.connected;
    }
  }

  onServerDisonnectedPeer(_: Server, peer: Peer) {
    this.enemies[peer.id]?.destroy();
    delete this.enemies[peer.id];
  }

  onServerAbortConnectedToPeer(_: Server, peer: Peer) {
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
    case PacketType.Ability:
      enemy.abilityMessage = message;
      break;
    case PacketType.KillCount:
      enemy.killCountMessage = message;
      break;
    }
  }

  update(_: Engine) {
  }
}

export default class Enemy extends Tofu {
  srv: Server;
  id: string;
  connected: boolean = false;
  _initalRankUpdated: boolean = false;
  statusMessage: Message | null = null; 
  statusReceived: boolean = false;
  statusInquiriedAt: number = 0;
  damageMessage: Message | null = null; 
  profileMessage: Message | null = null; 
  profileReceived: boolean = false;
  profileInquiriedAt: number = 0;
  abilityMessage: Message | null = null; 
  abilityReceived: boolean = false;
  abilityInquiriedAt: number = 0;
  killCountMessage: Message | null = null; 

  constructor(ge: Engine, srv: Server, id: string) {
    super(ge);
    this.srv = srv;

    this.id = id;
    this.ge.appendModel(this);

    this.ranking.targetNotConnected = true;
  }

  update(ge: Engine) {
    super.update(ge);

    if (!this.connected) {
      if (!this._initalRankUpdated) {
        this.ranking.updateRank();
        this._initalRankUpdated = true;
      }
      return;
    }

    this.ranking.targetNotConnected = false;

    if (this.statusMessage) {
      this.statusReceived = true;

      const { modelMatrix, life, state } = StatusPacket.decode(this.statusMessage.data);
      
      this.modelMatrix = modelMatrix;
      this.life = life;

      if (this.state != state) {
        this.state = state;
        this.stateChangedAt = ge.now;
      }

      this.statusMessage = null;
    }

    if (!this.statusReceived) {
      if (200 < ge.now - this.statusInquiriedAt) {
        this.srv.unicast(this.id, StatusInquiryPacket.encode());
        this.statusInquiriedAt = ge.now;
      }
    }

    if (this.damageMessage) {
      const damage = DamagePacket.decode(this.damageMessage.data)
      this.damageDisplay.value = damage;
      this.damage = damage;
      this.damageMessage = null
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

    if (this.abilityMessage) {
      this.abilityReceived = true;
      const ability = AbilityPacket.decode(this.abilityMessage.data);
      this.ability.type = ability.type;
      this.ability.timeLeft = ability.timeLeft;
      this.ability.obtained = ability.obtained;
      this.abilityMessage = null;
    }

    if (!this.abilityReceived) {
      if (200 < ge.now - this.abilityInquiriedAt) {
        this.srv.unicast(this.id, AbilityInquiryPacket.encode());
        this.abilityInquiriedAt = ge.now;
      }
    }

    if (this.killCountMessage) {
      const { count, silent } = KillCountPacket.decode(this.killCountMessage.data);
      this.killCount = count;
      this.killCountUpdatedAt = this.ge.now;
      if (!silent) {
        this.killCountDisplay.value = this.killCount;
      }
      this.ranking.updateRank();
      this.killCountMessage = null;
    }

    if (!this.ready) {
      if (this.statusReceived && this.profileReceived && this.abilityReceived && this.state == TofuState.Alive) {
        this.ready = true;
        this.ranking.updateRank();
      }
    }

    if (this.canCollide) {
      const player = this.ge.queryModel(Player);
      const collided = player.canCollide && this.collider.collideTo(player.collider);
      if (collided) {
        const oppositeV = player.collide(this);
        if (oppositeV) {
          this.srv.unicast(this.id, CollideVPacket.encode(oppositeV));
        }
      }
    }
  }

  destroy() {
    this.ge.removeModel(this);
    this.info.destroy();
    this.damageDisplay.destroy();
    this.ranking.updateRank();
  }
}
