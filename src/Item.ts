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
const State2Number: Record<State, number> = {
  "up": 0,
  "down": 1,
  "bound": 2,
  "stop": 3,
};
const Number2State: Record<string, State> = {
  "0": "up",
  "1": "down",
  "2": "bound",
  "3": "stop",
};

export default class Item extends Model {
  id: string;
  verticalV: number;
  horizontalV: Vector3;
  state: State;
  ability: Ability;

  stage: Stage;
  collider: SphereCollider;

  static local(
    ge: Engine,
    stage: Stage,
    position: Vector3,
    abilityType: number
  ) {
    const id = randomBase62(8);

    const verticalV = 1;
    const horizontalV = Vector3.random(10)
    horizontalV.y = 0;

    const state = "up";

    const question = !abilityType;

    const lot = [
      AbilityType.SpeedDown,
      AbilityType.SpeedUp,
      AbilityType.ShotGun,
    ];
    
    abilityType = abilityType || lot[Math.floor(Math.random() * lot.length)];
    const abilityTimeLeft = Ability.timeLeftFor(abilityType);

    return new Item(
      ge,
      stage,
      id,
      position,
      verticalV,
      horizontalV,
      state,
      abilityType,
      abilityTimeLeft,
      question
    );
  }

  constructor(
    ge: Engine,
    stage: Stage,
    id: string,
    position: Vector3,
    verticalV: number,
    horizontalV: Vector3,
    state: State,
    abilityType: number,
    abilityTimeLeft: number,
    question: boolean,
  ) {
    super(ge);

    this.id = id;
    this.modelMatrix = Matrix4.fromTranslation(position);
    this.verticalV = verticalV;
    this.horizontalV = horizontalV;
    this.state = state;

    this.ability = new Ability(ge);
    this.ability.type = abilityType;
    this.ability.timeLeft = abilityTimeLeft;
    this.ability.question = question;

    this.appendChild(this.ability);

    this.stage = stage;

    this.collider = new SphereCollider(this, new Vector3(0, 0, 0), 0.5);
    this.collider.transform = this.modelMatrix;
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

  feed(
    position: Vector3,
    abilityType: number,
    remote?: {
      id: string,
      verticalV: number;
      horizontalV: Vector3,
      state: State,
      abilityTimeLeft: number;
      question: boolean;
    }
  ) {
    const item = remote ? new Item(
      this.ge,
      this.stage,
      remote.id,
      position,
      remote.verticalV,
      remote.horizontalV,
      remote.state,
      abilityType,
      remote.abilityTimeLeft,
      remote.question
    ) : Item.local(this.ge, this.stage, position, abilityType);

    this.ge.appendModel(item);
    this.items[item.id] = item;

    if (!remote) {
      this.srv.broadcast(this.makeItemPacket(item));
    }
  }

  makeItemPacket(item: Item) {
    return ItemPacket.encode(
      item.id,
      item.modelMatrix.translation(),
      item.verticalV,
      item.horizontalV,
      State2Number[item.state],
      item.ability.type,
      item.ability.timeLeft,
      item.ability.question
    );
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
        const { id, position, verticalV, horizontalV, state, abilityType, abilityTimeLeft, question } = ItemPacket.decode(message.data);
        if (!this.items[id]) {
          this.feed(position, abilityType, {
            id,
            verticalV,
            horizontalV,
            state: Number2State[state],
            abilityTimeLeft,
            question,
          });
        }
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

  onServerConnectedPeer(_: Server, peer: Peer) {
    Object.values(this.items).forEach((item) => {
      this.srv.unicast(peer.id, this.makeItemPacket(item));
    });
  }
}
