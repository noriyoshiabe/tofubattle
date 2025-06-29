import { ulid } from "ulid";
import { Vector3, Vector2 } from "./Matrix";
import Engine from "./Engine";
import Player from "./Player";
import type { PlayerDelegate } from "./Player";
import Server from "./Server";
import Queue from "./Queue";

export default class NPC extends Player {
  _id: string;
  ctx: NPCContext;

  constructor(ge: Engine) {
    const ctx = new NPCContext(ge);

    super(ge, null as unknown as Server, ctx);

    this._id = ulid();
    this.ctx = ctx;
    this.ctx.npc = this;
    this.ctx.start();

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
          this.collide(npcOrPlayer, { collideV: oppositeV });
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
  moveDestination: Vector3 = new Vector3([0, 0, 0]);
  speedWeight: number = 0;
  shotTarget: Vector3 | null = null;
  autoFireElapsed: number = 0;
  evtQ: Queue<EventInfo> = new Queue<EventInfo>();

  constructor(ge: Engine) {
    this.ge = ge;
    this.state = new DeadState();
  }

  start() {
    this.state.entry(this);
  }

  update(_: Engine) {
    const nextState = this.state.update(this);
    if (this.state != nextState) {
      this.changeState(nextState);
    }

    let evtInfo;
    while (evtInfo = this.evtQ.dequeue()) {
      const nextState = this.state.onEvent(this, evtInfo.evt, evtInfo.args);
      if (this.state != nextState) {
        this.changeState(nextState);
      }
    }
  }

  changeState(nextState: State) {
    this.state.exit(this);
    this.state = nextState;
    this.state.entry(this);
  }

  onEvent(evt: Event, ...args: any[]) {
    this.evtQ.enqueue({ evt, args });
  }

  get id() {
    return this.npc._id;
  }

  onDestroy() {}

  onStart() {
    this.onEvent("Start");
  }

  onRespawn() {
    this.onEvent("Respawn");
  }

  onDamage(damage: number) {
    this.onEvent("Damage", damage);
  }

  onApplyAbility() {
    this.onEvent("ApplyAbility");
  }

  onDropAbility() {
    this.onEvent("DropAbility");
  }

  onDead() {
    this.onEvent("Dead");
  }

  moveVector(dt: number) {
    const v = this.moveDestination.clone().subtract(this.npc.position).normalize();
    v.normalize().scale(this.npc.speed * 0.5 * (dt / 1000) * this.speedWeight);
    return v;
  }

  shotVector(position: Vector3) {
    if (this.shotTarget) {
      this.autoFireElapsed += this.ge.dt;
      if (this.ge.config.autoFire.interval < this.autoFireElapsed) {
        this.autoFireElapsed = this.autoFireElapsed % this.ge.config.autoFire.interval;
        return this.shotTarget.clone().subtract(position);
      }
    }
    return null;
  }

  isNotAttemptToMove() {
    return this.moveDestination.equals(this.npc.position);
  }

  didUpdateStatus() {}
  syncAbilityTimeLeft() {}
}

type Event = "Start" | "Respawn" | "Damage" | "ApplyAbility" | "DropAbility" | "Dead";
type EventInfo = {
  evt: Event,
  args: any[],
};

interface State {
  entry(ctx: NPCContext): void;
  update(ctx: NPCContext): State;
  onEvent(ctx: NPCContext, evt: Event, ...args: any[]): State;
  exit(ctx: NPCContext): void;
};

class DeadState implements State {
  startedAt: number = 0;

  entry(ctx: NPCContext) {
    this.startedAt = ctx.ge.now;

    if (ctx.npc.killer instanceof Player) {
      ctx.npc.killer.incrementKillCount();
    }
  }

  update(ctx: NPCContext) {
    if (1000 < ctx.ge.now - this.startedAt) {
      ctx.npc.start();
    }
    return this;
  }

  onEvent(_ctx: NPCContext, evt: Event, ..._args: any[]) {
    switch (evt) {
    case "Start":
    case "Respawn":
      return new AliveState();
    }
    return this;
  }

  exit(_: NPCContext) {
  }
}

class AliveState implements State {
  state: State = new Alive_PatrolState();

  entry(_: NPCContext) {
  }

  update(ctx: NPCContext) {
    return this.state.update(ctx);
  }

  onEvent(ctx: NPCContext, evt: Event, ...args: any[]) {
    switch (evt) {
    case "Dead":
      return new DeadState();
    }
    return this.state.onEvent(ctx, evt, args);
  }

  exit(_: NPCContext) {
  }
}

class Alive_PatrolState implements State {
  entry(_: NPCContext) {
  }

  update(ctx: NPCContext) {
    const position = ctx.npc.position;
    position.y = ctx.npc.clampBuffer;

    if (2 > ctx.moveDestination.distance(position)) {
      const points = ctx.npc.queryStage().fieldPaths[0].points.map((p) => new Vector2(p.x, p.z));
      const radius = Math.min(...points.map((p) => p.magnitude()));
      const v = new Vector3(radius * Math.random(), ctx.npc.clampBuffer, 0).rotateY([0, 0, 0], Math.random() * 360);
      ctx.moveDestination = v;
    }

    ctx.speedWeight = 0.2;

    return this;
  }

  onEvent(_ctx: NPCContext, _evt: Event, ..._args: any[]) {
    return this;
  }

  exit(_: NPCContext) {
  }
}
