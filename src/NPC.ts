import { ulid } from "ulid";
import { Vector3 } from "./Matrix";
import Engine from "./Engine";
import Player from "./Player";
import type { PlayerDelegate } from "./Player";
import Server from "./Server";

export default class NPC extends Player {
  _id: string;
  ctx: NPCContext;

  constructor(ge: Engine) {
    const ctx = new NPCContext(ge);

    super(ge, null as unknown as Server, ctx);

    this._id = ulid();
    this.ctx = ctx;
    this.ctx.npc = this;

    this.info.rendererClass = null;
    this.ranking.rendererClass = null;
  }

  update(ge: Engine) {
    super.update(ge);

    const npcOrPlayers = this.ge.queryModels(NPC) as Player[];
    const player = this.ge.queryModel(Player);
    if (player) {
      npcOrPlayers.push(player);
    }

    for (let npcOrPlayer of npcOrPlayers) {
      if (npcOrPlayer != this) {
        const collided = npcOrPlayer.ready && npcOrPlayer.state != "dead" && this.collider.collideTo(npcOrPlayer.collider);
        if (collided) {
          npcOrPlayer.collide(this);
          const oppositeV = npcOrPlayer.collideV.clone().rotateY([0, 0, 0], 180 + Math.random() * 30 - 15);
          this.collide(npcOrPlayer);
        }
      }
    }

    this.ctx.update(ge);
  }
}

class NPCContext implements PlayerDelegate {
  ge: Engine;
  state: State;
  npc: NPC = null as unknown as NPC;

  constructor(ge: Engine) {
    this.ge = ge;
    this.state = new DeadState();
    this.state.entry(this);
  }

  update(_: Engine) {
    const nextState = this.state.update(this);
    if (this.state != nextState) {
      this.changeState(nextState);
    }
  }

  changeState(nextState: State) {
    this.state.exit(this);
    this.state = nextState;
    this.state.entry(this);
  }

  get id() {
    return this.npc._id;
  }

  onDestroy() {}

  onStart() {
    this.npc.ranking.updateRank();
  }

  onRespawn() {
  }

  onDamage(_damage: number) {
  }

  onApplyAbility() {
  }

  onDropAbility() {
  }

  onDead() {
    if (this.npc.killer instanceof Player) {
      this.npc.killer.incrementKillCount();
    }
  }

  moveVector(dt: number) {
    return this.state.moveVector(dt);
  }

  shotVector(_position: Vector3) {
    return null;
  }

  isNotAttemptToMove() {
    return true;
  }

  didUpdateStatus() {
  }

  syncAbilityTimeLeft() {
  }
}

interface State {
  entry(ctx: NPCContext): void;
  update(ctx: NPCContext): State;
  exit(ctx: NPCContext): void;

  moveVector(_dt: number): Vector3;
};

class DeadState implements State {
  startedAt: number = 0;

  entry(ctx: NPCContext) {
    this.startedAt = ctx.ge.now;
  }

  update(ctx: NPCContext) {
    if (1000 < ctx.ge.now - this.startedAt) {
      ctx.npc.start();
      return new AliveState();
    }
    return this;
  }

  exit(_: NPCContext) {
  }

  moveVector(_dt: number) {
    return new Vector3([0, 0, 0]);
  }
}

class AliveState implements State {
  entry(_: NPCContext) {
  }

  update(_: NPCContext) {
    return this;
  }

  exit(_: NPCContext) {
  }

  moveVector(_dt: number) {
    return new Vector3([0, 0, -0.05]);
  }
}
