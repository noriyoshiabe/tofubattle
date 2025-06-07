import { Vector3 } from "./Matrix";
import Engine from './Engine';
import type { Message } from './Engine';
import Model from './Model';
import Tofu, { State2Number, Number2State } from './Tofu';
import Peer from './Peer';
import Player from './Player';
import { PacketType, StatusPacket, ProfilePacket, StatusInquiryPacket, ProfileInquiryPacket, CollideVPacket, DamagePacket } from './Packet';

export class Enemies extends Model {
  enemies: Record<string, Enemy | undefined> = {};

  constructor(ge: Engine) {
    super(ge);
  }

  update(ge: Engine) {
    for (const evt of ge.networkEvents) {
      switch (evt.type) {
        case "PeerConnected":
          {
            const id = (evt.data as Peer).id;
            this.enemies[id]?.destroy();
            this.enemies[id] = new Enemy(ge, id);
          }
          break;
        case "PeerDisconnected":
          {
            const id = (evt.data as Peer).id;
            this.enemies[id]?.destroy();
            delete this.enemies[id];
          }
          break;
      }
    }

    for (const m of ge.queryMessages(PacketType.Status)) {
      const enemy = this.enemies[m.peer.id];
      if (enemy) {
        enemy.statusMessage = m;
      }
    }

    for (const m of ge.queryMessages(PacketType.Damage)) {
      const enemy = this.enemies[m.peer.id];
      if (enemy) {
        enemy.damageMessage = m;
      }
    }

    for (const m of ge.queryMessages(PacketType.Profile)) {
      const enemy = this.enemies[m.peer.id];
      if (enemy) {
        enemy.profileMessage = m;
      }
    }

    for (const id in this.enemies) {
      this.enemies[id]?.update(ge);
    }
  }

  render(ge: Engine) {
    for (const id in this.enemies) {
      this.enemies[id]?.render(ge);
    }
  }
}

export default class Enemy extends Tofu {
  id: string;
  statusMessage: Message | null = null; 
  damageMessage: Message | null = null; 
  statusReceived: boolean = false;
  statusInquiriedAt: number = 0;
  profileMessage: Message | null = null; 
  profileReceived: boolean = false;
  profileInquiriedAt: number = 0;

  constructor(ge: Engine, id: string) {
    super(ge);
    this.id = id;
    this.info.hidden = true;
    this.damageDisplay.hidden = true;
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
      if (1000 < ge.now - this.statusInquiriedAt) {
        ge.unicast(this.id, StatusInquiryPacket.encode());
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
      if (1000 < ge.now - this.profileInquiriedAt) {
        ge.unicast(this.id, ProfileInquiryPacket.encode());
        this.profileInquiriedAt = ge.now;
      }
    }

    if (this.statusReceived && this.profileReceived) {
      this.info.hidden = false;
      this.damageDisplay.hidden = false;
    }

    this.collider.transform = this.modelMatrix;

    if (this.state != "dead") {
      const playerColliders = this.ge.queryrColliders(Player);
      for (const pc of playerColliders) {
        const player = (pc.target as Player);
        const collided = this.statusReceived && player.state != "dead" && this.collider.collideTo(pc);
        if (collided) {
          let v = player.position.subtract(this.position);
          if (v.isZero()) {
            v = Vector3.random(1.5);
            v.y = 0;
          } else {
            v.normalize();
            v.scale(1.5);
            v.rotateY([0, 0, 0], Math.random() * 30 - 15);
          }
          player.collideV = v;

          const oppositeV = v.clone().rotateY([0, 0, 0], 180 + Math.random() * 30 - 15);
          ge.unicast(this.id, CollideVPacket.encode(oppositeV));
        }
      }
    }
  }

  destroy() {
    this.ge.unregisterCollider(this.collider);
    this.info.destroy();
    this.damageDisplay.destroy();
  }

  render(ge: Engine) {
    if (!this.statusReceived) {
      return;
    }
    super.render(ge);
  }
}
