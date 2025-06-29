import { faker } from '@faker-js/faker';
import { Vector3, Vector2 } from "./Matrix";
import Engine from "./Engine";
import Player from "./Player";
import type { PlayerDelegate } from "./Player";
import Server from "./Server";
import Queue from "./Queue";
import { randomBase62 } from "./Util";
import { debugView } from "./DebugView";

export default class NPC extends Player {
  _id: string;
  ctx: NPCContext;

  constructor(ge: Engine, srv: Server) {
    const ctx = new NPCContext(ge);

    super(ge, srv, ctx);

    this._id = randomBase62(4);
    this.ctx = ctx;
    this.ctx.npc = this;
    this.ctx.start();

    do {
      this.info.nickname = faker.internet.username();
    } while (8 < this.info.nickname.length);

    this.ranking.rendererClass = null;
  }

  update(ge: Engine) {
    super.update(ge);

    const npcOrPlayers = this.ge.queryModels(NPC) as Player[];
    const player = this.ge.queryModel(Player);
    if (player) {
      npcOrPlayers.push(player);
    }

    if (this.ready && this.state != "dead") {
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
      const nextState = this.state.onEvent(this, evtInfo.evt, ...evtInfo.args);
      if (this.state != nextState) {
        this.changeState(nextState);
      }
    }

    const enemies = this.ge.queryModelsByTag<Player>("Tofu").filter((p) => p != this.npc && p.state != "dead");
    if (this.enemies.length < enemies.length) {
      this.onEvent("Encount", this.findTarget(enemies)!);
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
    if (import.meta.env.VITE_DEBUG_NPC_STATE) {
      debugView.log(`[NPC-${this.npc.id}] ${this.state.constructor.name} -> ${next.constructor.name}`)
    }
    this.state.exit(this);
    this.state = next;
    this.state.entry(this);
  }

  onEvent(evt: Event, ...args: any[]) {
    this.evtQ.enqueue({ evt, args });
  }

  findTarget(enemies?: Player[]) {
    const _enemies = enemies || this.enemies;
    return _enemies.slice().sort((a, b) => {
      return new Vector2(a.modelMatrix[12], a.modelMatrix[14]).distance(new Vector2(b.modelMatrix[12], b.modelMatrix[14]));
    })[0];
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
        const v = this.shotTarget.clone().subtract(position);
        v.rotateY([0, 0, 0], Math.sin(this.ge.now) * 15 * (1 - this.shotAccuracy));
        return v;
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

abstract class State<P extends State | any = any> {
  _parent?: State;
  _child?: State;

  get parent(): P {
    return this._parent as P;
  }

  constructor(child?: State) {
    this._child = child;
    if (child) {
      child._parent = this;
    }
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
    if (import.meta.env.VITE_DEBUG_NPC_STATE) {
      if (this._child) {
        debugView.log(`[NPC-${ctx.npc.id}] ${this._child.constructor.name} -> ${next.constructor.name}`)
      }
    }
    if (!next._parent) {
      next._parent = this;
    }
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

    ctx.speedWeight = 0.4;
    ctx.moveDestination = new Vector3(0, ctx.npc.clampBuffer, 0);
  }

  update(ctx: NPCContext) {
    if (1000 < ctx.ge.now - this.startedAt) {
      if (!ctx.npc.ready) {
        ctx.npc.start();
      } else {
        ctx.npc.respawn();
      }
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
    ctx.speedWeight = 0.4;
    ctx.shotTarget = null;

    if (ctx.enemies.length) {
      ctx.onEvent("Encount", ctx.enemies[0]);
    }

    this.changeMoveDestination(ctx);
  }

  update(ctx: NPCContext) {
    const position = ctx.npc.position;
    position.y = ctx.npc.clampBuffer;

    if (2 > ctx.moveDestination.distance(position)) {
      this.changeMoveDestination(ctx);
    }

    return this;
  }

  onEvent(_ctx: NPCContext, evt: Event, ...args: any[]) {
    switch (evt) {
    case "Dead":
      return new DeadState();
    case "Encount":
      return new EncountState(args[0] as Player);
    }
    return this;
  }

  changeMoveDestination(ctx: NPCContext) {
    const points = ctx.npc.queryStage().fieldPaths[0].points.map((p) => new Vector2(p.x, p.z));
    const radius = Math.min(...points.map((p) => p.magnitude()));
    const v = new Vector3(radius * Math.random(), ctx.npc.clampBuffer, 0).rotateY([0, 0, 0], Math.random() * 360);
    ctx.moveDestination = v;
  }
}

class EncountState extends State {
  target: Player;
  findInterval: number = 0;

  constructor(target: Player) {
    super(new Encount_ChaseState());
    this.target = target;
  }

  entry(ctx: NPCContext) {
    super.entry(ctx);
  }

  update(ctx: NPCContext) {
    super.update(ctx);

    this.findInterval += ctx.ge.dt;
    if (1000 < this.findInterval) {
      this.findInterval = this.findInterval - 1000;
      const target = ctx.findTarget();
      if (target) {
        this.target = target;
      }
    }

    ctx.shotTarget = this.target.position;

    return this;
  }

  onEvent(ctx: NPCContext, evt: Event, ...args: any[]) {
    super.onEvent(ctx, evt, args);

    switch (evt) {
    case "Dead":
      return new DeadState();
    case "Gone":
      if (this.target == args[0]) {
        const target = ctx.findTarget();
        if (target) {
          this.target = target;
        } else {
          return new PatrolState();
        }
      }
      break;
    }

    return this;
  }
}

class Encount_ChaseState extends State<EncountState> {
  entry(ctx: NPCContext) {
    ctx.shotAccuracy = 0.5;
    ctx.speedWeight = 0.8;
  }

  update(ctx: NPCContext) {
    ctx.moveDestination = this.parent.target.position;

    const distance = this.parent.target.position.distance(ctx.npc.position);
    if (5 > distance) {
      return new Encount_AttackState();
    }

    return this;
  }
}

class Encount_AttackState extends State<EncountState> {
  zigzagInterval: number = 0;

  entry(ctx: NPCContext) {
    ctx.shotAccuracy = 0.7;
    ctx.speedWeight = 0.7;
    this.zigzagInterval = this.changeMoveDestination(ctx);
  }

  update(ctx: NPCContext) {
    const distance = this.parent.target.position.distance(ctx.npc.position);
    if (10 < distance) {
      return new Encount_ChaseState();
    } else if (1 > distance) {
      this.zigzagInterval = this.changeMoveDestination(ctx);
      return this;
    }

    this.zigzagInterval -= ctx.ge.dt;
    if (0 > this.zigzagInterval) {
      this.zigzagInterval = this.changeMoveDestination(ctx);
    }

    if (40 > ctx.npc.life) {
      return new Encount_FallbackState();
    }

    return this;
  }

  changeMoveDestination(ctx: NPCContext) {
    const npcPosition = ctx.npc.position;
    const v = new Vector3(5 + 5 * Math.random(), 0, 0).rotateY([0, 0, 0], Math.random() * 360);
    ctx.moveDestination = v.add(npcPosition);
    return 200 + 200 * Math.random();
  }
}

class Encount_FallbackState extends State<EncountState> {
  changeInterval: number = 0;

  entry(ctx: NPCContext) {
    ctx.shotAccuracy = 0.3;
    ctx.speedWeight = 1;
    this.changeInterval = this.changeMoveDestination(ctx);
  }

  update(ctx: NPCContext) {
    if (2 > ctx.moveDestination.distance(ctx.npc.position)) {
      this.changeInterval = this.changeMoveDestination(ctx);
    }

    this.changeInterval -= ctx.ge.dt;
    if (0 > this.changeInterval) {
      this.changeInterval = this.changeMoveDestination(ctx);
    }

    if (90 < ctx.npc.life) {
      return new Encount_ChaseState();
    }

    return this;
  }

  changeMoveDestination(ctx: NPCContext) {
    const points = ctx.npc.queryStage().fieldPaths[0].points.map((p) => new Vector2(p.x, p.z));
    const radius = Math.min(...points.map((p) => p.magnitude()));

    const targetPosition = new Vector2(this.parent.target.modelMatrix[12], this.parent.target.modelMatrix[14]);
    const farthest = [...new Array(15)].map((_, i) => i * 24).map((degree) => new Vector2(0, radius * -0.9).rotate([0, 0], degree)).sort((a, b) => {
      return b.distance(targetPosition) - a.distance(targetPosition);
    }).slice(0, 10)[Math.floor(Math.random() * 10)];

    ctx.moveDestination = new Vector3(farthest.x, ctx.npc.clampBuffer, farthest.y);
    return 500 + 500 * Math.random();
  }
}
