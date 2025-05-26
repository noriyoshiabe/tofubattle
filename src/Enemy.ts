import { vec3, glMatrix } from "gl-matrix";
import Engine from './Engine';
import type { Model, Message } from './Engine';
import Tofu, { State2Number, Number2State } from './Tofu';
import Peer from './Peer';
import Player from './Player';
import { PacketType, StatusPacket, ProfilePacket, StatusInquiryPacket, ProfileInquiryPacket } from './Packet';

export class Enemies implements Model {
  enemies: Record<string, Enemy | undefined> = {};

  constructor(_: Engine) {}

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

export default class Enemy extends Tofu implements Model {
  id: string;
  statusMessage: Message | null = null; 
  statusReceived: boolean = false;
  statusInquiriedAt: number = 0;
  profileMessage: Message | null = null; 
  profileReceived: boolean = false;
  profileInquiriedAt: number = 0;

  constructor(ge: Engine, id: string) {
    super(ge);
    this.id = id;
    this.info.hidden = true;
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

    if (!this.statusReceived) {
      if (1000 < ge.now - this.statusInquiriedAt) {
        ge.unicast(this.id, StatusInquiryPacket.encode());
        this.statusInquiriedAt = ge.now;
      }
    }

    if (this.profileMessage) {
      this.profileReceived = true;
      const profile = ProfilePacket.decode(this.profileMessage.data);
      this.info.name = profile.name;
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
    }

    this.collider.transform = this.modelMatrix;

    const playerColliders = this.ge.queryrColliders(Player);
    for (const pc of playerColliders) {
      const player = (pc.target as Player);
      const collided = this.statusReceived && player.state != "dead" && this.collider.collideTo(pc);
      if (collided) {
        let v = vec3.sub(vec3.create(), player.position, this.position);
        if (vec3.equals(v, vec3.create())) {
          v = vec3.random(v, 1.5);
          v[1] = 0;
        } else {
          vec3.normalize(v, v);
          vec3.scale(v, v, 1.5);
          vec3.rotateY(v, v, vec3.create(), glMatrix.toRadian(Math.random() * 30 - 15));
        }
        player.collideV = v;
      }
    }
  }

  destroy() {
    this.ge.unregisterCollider(this.collider);
    this.info.destroy();
  }

  render(ge: Engine) {
    if (!this.statusReceived) {
      return;
    }
    super.render(ge);
  }
}
