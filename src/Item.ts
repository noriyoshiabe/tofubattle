import { Vector3, Matrix4 } from "./Matrix";
import Engine from "./Engine";
import Model from "./Model";
import { SphereCollider } from "./Collider";
import Stage from "./Stage";
import type { StageActor } from "./Stage";
import Server from "./Server";
import Peer from "./Peer";
import type { ServerObserver, Message } from "./Server";
import { PacketType, ItemPacket, ItemObtainPacket } from "./Packet";
import Player from "./Player";
import Enemy from "./Enemy";
import Ability, { AbilityType } from "./Ability";
import { randomBase62, shuffle } from "./Util";
import { debugView } from "./DebugView";

export const ItemState = {
  Up: 0,
  Down: 1,
  Bound: 2,
  Stop: 3,
} as const;
export type ItemState = typeof ItemState[keyof typeof ItemState];

class Lot {
  static _abilitys: AbilityType[] = [
    AbilityType.SpeedDown,
    AbilityType.SpeedUp,
    AbilityType.ShotGun,
    AbilityType.Shield,
    AbilityType.Magnum,
    AbilityType.AutoRecovery,
  ];

  static _lot: AbilityType[] = shuffle([...Array(24).keys()].map((n) => Lot._abilitys[n % 6]));
  static _index: number = 0;

  static _debug: Record<number, number> = {};

  static next() {
    const ret = Lot._lot[Lot._index];

    Lot._index++;
    if (Lot._lot.length <= Lot._index) {
      Lot._index = 0;
      Lot._lot = shuffle(Lot._lot);
    }

    if (import.meta.env.VITE_DEBUG_ITEM) {
      Lot._debug[ret] = (Lot._debug[ret] ?? 0) + 1;
      const itemCaunts = Object.keys(Lot._debug).map((a) => `${a}:${Lot._debug[Number(a)]}`);
      const total = Object.values(Lot._debug).reduce((s, c) => s + c, 0);
      debugView.log(itemCaunts.join(", ") + " total:" + total);
    }

    return ret;
  }
}

export default class Item extends Model implements StageActor {
  id: string;
  horizontalV: Vector3;
  state: ItemState;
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

    let gravityV: number;
    let horizontalV: Vector3;

    const stage = ge.queryModelByTag<Stage>("Stage");
    if (position.y < stage.yCoodinateForOutOfState) {
      gravityV = 2;
      position.y += stage.yCoodinateForOutOfState - position.y;
      horizontalV = new Vector3(-position.x, 0, -position.z).normalize().scale(-stage.distanceToFallDown(position) + 10);
      horizontalV.rotateY([0, 0, 0], Math.random() * 60 - 30);
    } else {
      gravityV = 1;
      horizontalV = Vector3.random(10);
      horizontalV.y = 0;
    }

    const state = ItemState.Up;

    const question = !abilityType;

    abilityType = abilityType || Lot.next();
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
    state: ItemState,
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
  }

  update(ge: Engine) {
    if (this.state != ItemState.Stop) {
      const v = this.horizontalV.clone().scale((ge.dt / 1000));
      this.modelMatrix.translate(v);

      const stage = this.ge.queryModelByTag<Stage>("Stage");
      const prevY = this.modelMatrix[13];
      const position = stage.applyGravity(this, this.position);
      if (prevY != position.y) {
        this.modelMatrix = Matrix4.fromTranslation(position);
      }

      if (this.state == ItemState.Up && 0 >= this.gravityV) {
        this.state = ItemState.Down;
      }

      if (this.state == ItemState.Down && 0 == this.gravityV) {
        this.gravityV = 0.5;
        this.state = ItemState.Bound;
      }

      if (this.state == ItemState.Bound && 0 == this.gravityV) {
        this.state = ItemState.Stop;
      }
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

  clear() {
    Object.values(this.items).forEach((item) => this.ge.removeModel(item));
    this.items = {};
  }

  feed(
    position: Vector3,
    abilityType: AbilityType,
    remote?: {
      id: string,
      gravityV: number;
      horizontalV: Vector3,
      state: ItemState,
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
      item.state,
      item.ability.type,
      item.ability.timeLeft,
      item.ability.question
    );
  }

  update(ge: Engine) {
    const targets = ge.queryModelsByTag<Player>("Tofu").filter((p) => !(p instanceof Enemy));

    Object.values(this.items).forEach((item) => {
      for (const target of targets) {
        const collided = target.canCollide && item.state != ItemState.Up && item.collider.collideTo(target.collider);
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
            state,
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
