import { Vector3, Matrix4 } from "./Matrix";
import Engine from './Engine';
import Model from './Model';
import { SphereCollider } from './Collider';
import Stage from './Stage';
import Server from "./Server";
import Peer from "./Peer";
import type { ServerObserver, Message } from "./Server";
import { PacketType, ItemPacket, ItemObtainPacket } from './Packet';
import Player from "./Player";
import Ability, { AbilityType } from "./Ability";
import { randomBase62 } from "./Util";

type State = "up" | "down" | "bound" | "stop";

export default class Item extends Model {
  id: string;
  verticalV: number = 1;
  horizontalV: Vector3;
  state: State = "up";
  collider: SphereCollider;
  stage: Stage;
  ability: Ability;

  constructor(ge: Engine, stage: Stage, id: string, position: Vector3, horizontalV: Vector3, abilityType: number, question: boolean) {
    super(ge);

    this.id = id;
    this.modelMatrix = Matrix4.fromTranslation(position);
    this.horizontalV = horizontalV;

    this.ability = new Ability(ge);
    this.ability.type = abilityType;
    this.ability.question = question;
    this.appendChild(this.ability);

    this.stage = stage;

    this.collider = new SphereCollider(this, new Vector3(0, 0, 0), 0.5);
  }

  update(ge: Engine) {
    if (this.state != "stop") {
      const v = new Vector3(0, this.verticalV, 0);
      v.add(this.horizontalV.clone().scale((ge.dt / 1000)));
      this.modelMatrix.translate(v);

      this.verticalV -= (ge.dt / 1000 * 5);

      if (this.state == "up" && 0 >= this.verticalV) {
        this.state = "down";
      }

      if (0.5 > this.modelMatrix[13]) {
        this.modelMatrix[13] = 0.5;

        if (this.state == "down") {
          this.verticalV = 0.5;
          this.state = "bound";
        } else {
          this.state = "stop";
        }
      }

      const position = this.position;
      this.stage.clampPosition(position);
      this.modelMatrix = Matrix4.fromTranslation(position);

      this.collider.transform = this.modelMatrix;
    }
  }
}

export class Items extends Model implements ServerObserver {
  srv: Server;
  stage: Stage;
  items: Record<string, Item>;

  constructor(ge: Engine, srv: Server, stage: Stage) {
    super(ge);

    this.srv = srv;
    this.srv.addObserver(this);

    this.stage = stage;
    this.items = {};
  }

  destroy() {
    this.srv.removeObserver(this);
  }

  feed(position: Vector3, options: {
    remote?: boolean;
    id?: string,
    horizontalV?: Vector3,
    abilityType?: number;
    question?: boolean;
  } = {}) {
    const id = options.id || randomBase62(8);
    const horizontalV = options.horizontalV || (() => {
      const v =  Vector3.random(10)
      v.y = 0;
      return v;
    })();

    const lot = [
      AbilityType.SpeedDown,
      AbilityType.SpeedUp,
      AbilityType.ShotGun,
    ];
    const abilityType = options.abilityType || lot[Math.floor(Math.random() * lot.length)];
    const question = options.question != undefined ? options.question : !options.abilityType;

    const item = new Item(this.ge, this.stage, id, position, horizontalV, abilityType, question);
    this.ge.appendModel(item);
    this.items[item.id] = item;

    if (!options.remote) {
      this.srv.broadcast(ItemPacket.encode(item.id, position, horizontalV, abilityType, question));
    }
  }

  update(ge: Engine) {
    const player = ge.queryModel(Player);

    Object.values(this.items).forEach((item) => {
      const collided = player.ready && player.state != "dead" && item.state != "up" && item.collider.collideTo(player.collider);
      if (collided) {
        this.ge.removeModel(item);
        delete this.items[item.id];

        this.srv.broadcast(ItemObtainPacket.encode(item.id));

        player.applyAbility(item.ability.type);
      }
    });

    Object.values(this.items).forEach((item) => {
      item.ability.decrementTimeLeft(ge.dt);
      if (0 == item.ability.timeLeft) {
        this.ge.removeModel(item);
        delete this.items[item.id];
      }
    });
  }

  onServerPeerMessage(_srv: Server, _peer: Peer, message: Message) {
    switch (message.type) {
    case PacketType.Item:
      {
        const { id, position, horizontalV, abilityType, question } = ItemPacket.decode(message.data);
        this.feed(position, { remote: true, id, horizontalV, abilityType, question });
      }
      break;
    case PacketType.ItemObtain:
      {
        const id = ItemObtainPacket.decode(message.data);
        const item = this.items[id];
        if (item) {
          this.ge.removeModel(item);
          delete this.items[item.id];
        }
      }
      break;
    }
  }
}
