import { Vector3, Matrix4 } from "./Matrix";
import Engine from './Engine';
import Model from './Model';
import { SphereCollider } from './Collider';
import Stage from "./Stage";
import type { StageActor } from "./Stage";
import Server from "./Server";
import Peer from "./Peer";
import type { ServerObserver, Message } from "./Server";
import { PacketType, ItemPacket, ItemObtainPacket } from './Packet';
import Player from "./Player";
import Enemy from "./Enemy";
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

export default class Item extends Model implements StageActor {
  id: string;
  horizontalV: Vector3;
  state: State;
  ability: Ability;

  gravityV: number;
  clampBuffer: number = 0.5;

  collider: SphereCollider;

  static local(
    ge: Engine,
    position: Vector3,
    abilityType: AbilityType,
  ) {
    const id = randomBase62(8);

    const gravityV = 1;
    const horizontalV = Vector3.random(10)
    horizontalV.y = 0;

    const state = "up";

    const question = !abilityType;

    const lot = [
      AbilityType.SpeedDown,
      AbilityType.SpeedUp,
      AbilityType.ShotGun,
      AbilityType.Shield,
      AbilityType.Magnum,
    ];
    
    abilityType = abilityType || lot[Math.floor(Math.random() * lot.length)];
    const abilityTimeLeft = Ability.timeLeftFor(abilityType);

    return new Item(
      ge,
      id,
      position,
      gravityV,
      horizontalV,
      state,
      abilityType,
      abilityTimeLeft,
      question
    );
  }

  constructor(
    ge: Engine,
    id: string,
    position: Vector3,
    gravityV: number,
    horizontalV: Vector3,
    state: State,
    abilityType: AbilityType,
    abilityTimeLeft: number,
    question: boolean,
  ) {
    super(ge);

    this.id = id;
    this.modelMatrix = Matrix4.fromTranslation(position);
    this.gravityV = gravityV;
    this.horizontalV = horizontalV;
    this.state = state;

    this.ability = new Ability(ge);
    this.ability.type = abilityType;
    this.ability.timeLeft = abilityTimeLeft;
    this.ability.question = question;

    this.appendChild(this.ability);

    this.collider = new SphereCollider(this, new Vector3(0, 0, 0), 0.5);
    this.collider.transform = this.modelMatrix;
  }

  update(ge: Engine) {
    if (this.state != "stop") {
      const v = this.horizontalV.clone().scale((ge.dt / 1000));
      this.modelMatrix.translate(v);

      const stage = this.ge.queryModelByTag<Stage>("Stage");
      const prevY = this.modelMatrix[13];
      const position = stage.applyGravity(this, this.position);
      if (prevY != position.y) {
        this.modelMatrix = Matrix4.fromTranslation(position);
      }

      if (this.state == "up" && 0 >= this.gravityV) {
        this.state = "down";
      }

      if (this.state == "down" && 0 == this.gravityV) {
        this.gravityV = 0.5;
        this.state = "bound";
      }

      if (this.state == "bound" && 0 == this.gravityV) {
        this.state = "stop";
      }

      this.collider.transform = this.modelMatrix;
    }
  }
}

export class Items extends Model implements ServerObserver {
  srv: Server;
  items: Record<string, Item>;

  constructor(ge: Engine, srv: Server) {
    super(ge);

    this.srv = srv;
    this.srv.addObserver(this);

    this.items = {};
  }

  destroy() {
    this.srv.removeObserver(this);
    Object.values(this.items).forEach((item) => this.ge.removeModel(item));
  }

  feed(
    position: Vector3,
    abilityType: AbilityType,
    remote?: {
      id: string,
      gravityV: number;
      horizontalV: Vector3,
      state: State,
      abilityTimeLeft: number;
      question: boolean;
    }
  ) {
    const item = remote ? new Item(
      this.ge,
      remote.id,
      position,
      remote.gravityV,
      remote.horizontalV,
      remote.state,
      abilityType,
      remote.abilityTimeLeft,
      remote.question
    ) : Item.local(this.ge, position, abilityType);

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
      item.gravityV,
      item.horizontalV,
      State2Number[item.state],
      item.ability.type,
      item.ability.timeLeft,
      item.ability.question
    );
  }

  update(ge: Engine) {
    const targets = ge.queryModelsByTag<Player>("Tofu").filter((p) => !(p instanceof Enemy));

    Object.values(this.items).forEach((item) => {
      for (const target of targets) {
        const collided = target.canCollide && item.state != "up" && item.collider.collideTo(target.collider);
        if (collided) {
          this.ge.removeModel(item);
          delete this.items[item.id];

          this.srv.broadcast(ItemObtainPacket.encode(item.id));

          target.applyAbility(item.ability.type);
          break;
        }
      }
    });

    const stage = this.ge.queryModelByTag<Stage>("Stage");
    Object.values(this.items).forEach((item) => {
      if (0 == item.ability.timeLeft || stage.isOutOfStage(item.position)) {
        this.ge.removeModel(item);
        delete this.items[item.id];
      }
    });
  }

  onServerPeerMessage(_srv: Server, _peer: Peer, message: Message) {
    switch (message.type) {
    case PacketType.Item:
      {
        const { id, position, gravityV, horizontalV, state, abilityType, abilityTimeLeft, question } = ItemPacket.decode(message.data);
        if (!this.items[id]) {
          this.feed(position, abilityType, {
            id,
            gravityV,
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
