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

  constructor(ge: Engine, srv: Server) {
    const ctx = new NPCContext(ge);

    super(ge, srv, ctx);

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
  shotAccuracy: number = 0;
  autoFireElapsed: number = 0;
  evtQ: Queue<EventInfo> = new Queue<EventInfo>();
  enemies: Player[] = [];

  constructor(ge: Engine) {
    this.ge = ge;
    this.state = new DeadState();
  }

  start() {
    this.state.entry(this);
  }

  update(_: Engine) {
    const next = this.state.update(this);
    if (this.state != next) {
      this.changeState(next);
    }

    let evtInfo;
    while (evtInfo = this.evtQ.dequeue()) {
      const nextState = this.state.onEvent(this, evtInfo.evt, evtInfo.args);
      if (this.state != nextState) {
        this.changeState(nextState);
      }
    }

    const enemies = this.ge.queryModelsByTag<Player>("Tofu").filter((p) => p != this.npc && p.state != "dead");
    if (this.enemies.length < enemies.length) {
      this.onEvent("Encount");
    }
    if (this.enemies.length > enemies.length) {
      const map = enemies.reduce((h, e) => {
        h[e.id] = e;
        return h;
      }, {} as Record<string, Player>);
      for (let enemy of this.enemies) {
        if (!map[enemy.id]) {
          this.onEvent("Gone", enemy);
        }
      }
    }
    this.enemies = enemies;
  }

  changeState(next: State) {
    this.state.exit(this);
    this.state = next;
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

type Event = "Start" | "Respawn" | "Damage" | "ApplyAbility" | "DropAbility" | "Dead" | "Encount" | "Gone";
type EventInfo = {
  evt: Event,
  args: any[],
};

abstract class State {
  _parent?: State;
  _child?: State;

  constructor(child?: State) {
    this._child = child;
  }

  entry(ctx: NPCContext) {
    this._child?.entry(ctx);
  }

  update(ctx: NPCContext): State {
    const next = this._child?.update(ctx);
    if (next && next != this._child) {
      this.changeState(ctx, next);
    }
    return this;
  }

  onEvent(ctx: NPCContext, evt: Event, ...args: any[]): State {
    const next = this._child?.onEvent(ctx, evt, args);
    if (next && next != this._child) {
      this.changeState(ctx, next);
    }
    return this;
  }

  exit(ctx: NPCContext) {
    this._child?.exit(ctx);
  };

  changeState(ctx: NPCContext, next: State) {
    this._child?.exit(ctx);
    this._child = next;
    this._child.entry(ctx);
  }
};

class DeadState extends State {
  startedAt: number = 0;

  entry(ctx: NPCContext) {
    this.startedAt = ctx.ge.now;

    if (ctx.npc.killer instanceof Player) {
      ctx.npc.killer.incrementKillCount();
    }

    ctx.speedWeight = 0.2;
    ctx.moveDestination = new Vector3(0, ctx.npc.clampBuffer, 0);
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
      return new PatrolState();
    }
    return this;
  }
}

class PatrolState extends State {
  entry(ctx: NPCContext) {
    ctx.speedWeight = 0.2;
    ctx.shotTarget = null;

    if (ctx.enemies.length) {
      ctx.onEvent("Encount");
    }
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

    return this;
  }

  onEvent(_ctx: NPCContext, evt: Event, ..._args: any[]) {
    switch (evt) {
    case "Dead":
      return new DeadState();
    case "Encount":
      return new EncountState();
    }
    return this;
  }
}

class EncountState extends State {
  target: Player | null = null;

  constructor() {
    super(new Encount_ChaseState());
    this._child!._parent = this;
  }

  entry(ctx: NPCContext) {
    super.entry(ctx);
    this.target = this.findTarget(ctx);
  }

  update(ctx: NPCContext) {
    super.update(ctx);

    if (this.target) {
      ctx.moveDestination = this.target.position;
      ctx.shotTarget = this.target.position;
    }

    return this;
  }

  onEvent(ctx: NPCContext, evt: Event, ...args: any[]) {
    super.onEvent(ctx, evt, args);

    switch (evt) {
    case "Dead":
      return new DeadState();
    case "Gone":
      if (this.target == args[0]) {
        if (ctx.enemies.length) {
          this.target = this.findTarget(ctx);
        } else {
          return new PatrolState();
        }
      }
      break;
    }

    return this;
  }

  findTarget(ctx: NPCContext) {
    return ctx.enemies.slice().sort((a, b) => {
      return new Vector2(a.modelMatrix[12], a.modelMatrix[14]).distance(new Vector2(b.modelMatrix[12], b.modelMatrix[14]));
    })[0];
  }
}

class Encount_ChaseState extends State {
  get parent() {
    return this._parent as EncountState;
  }

  entry(ctx: NPCContext) {
    ctx.shotAccuracy = 0.3;
    ctx.speedWeight = 0.8;
  }
}
