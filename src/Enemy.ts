import Engine from './Engine';
import type { Model, Message } from './Engine';
import Tofu, { State2Number, Number2State } from './Tofu';
import Peer from './Peer';
import { PacketType, StatusPacket, StatusInquiryPacket } from './Packet';

export class Enemies implements Model {
  enemyMap: Record<string, Enemy> = {};

  constructor(_: Engine) {}

  update(ge: Engine) {
    for (const evt of ge.networkEvents) {
      switch (evt.type) {
        case "PeerConnected":
          {
            const id = (evt.data as Peer).id;
            this.enemyMap[id] = new Enemy(ge, id);
          }
          break;
        case "PeerDisconnected":
          {
            const id = (evt.data as Peer).id;
            this.enemyMap[id].destroy();
            delete this.enemyMap[id];
          }
          break;
      }
    }

    const messages = ge.queryMessages(PacketType.Status);
    for (const m of messages) {
      const enemy = this.enemyMap[m.peer.id];
      if (enemy) {
        enemy.statusMessage = m;
      }
    }

    for (const id in this.enemyMap) {
      const enemy = this.enemyMap[id];
      enemy.update(ge);
    }
  }

  render(ge: Engine) {
    for (const id in this.enemyMap) {
      this.enemyMap[id].render(ge);
    }
  }
}

export default class Enemy extends Tofu implements Model {
  id: string;
  statusMessage: Message | null = null; 
  statusReceived: boolean = false;

  constructor(ge: Engine, id: string) {
    super(ge);
    this.id = id;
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
    }

    this.statusMessage = null;

    if (!this.statusReceived) {
      ge.unicast(this.id, StatusInquiryPacket.encode());
    }

    this.collider.transform = this.modelMatrix;
  }

  destroy() {
    this.ge.unregisterCollider(this.collider);
  }

  render(ge: Engine) {
    if (!this.statusReceived) {
      return;
    }
    super.render(ge);
  }
}
