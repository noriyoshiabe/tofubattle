import { Vector3, Vector2 } from "./Matrix";
import Engine from "./Engine";
import { TofuState } from "./Tofu";
import Player from "./Player";
import type { PlayerDelegate } from "./Player";
import Server from "./Server";
import Queue from "./Queue";
import { randomBase62 } from "./Util";
import { debugView } from "./DebugView";
import { randomInt, sample } from "./Util";
import { firstNames } from "virtual:faker";
import Setting from "./Setting";
import type { SettingAttribute, SettingObserver } from "./Setting";
import { AbilityType } from "./Ability";

const Event = {
  Start: "Start",
  Respawn: "Respawn",
  Damage: "Damage",
  Dead: "Dead",
  Encount: "Encount",
  Gone: "Gone",
} as const;
export type Event = typeof Event[keyof typeof Event];

type EventInfo = {
  evt: Event,
  args: any[],
};

const Difficulty = {
  Easy: {
    speedWeight: 0.5,
    shotAccuracy: 0,
  },
  Normal: {
    speedWeight: 0.75,
    shotAccuracy: 0.25,
  },
  Hard: {
    speedWeight: 1.0,
    shotAccuracy: 0.5,
  },

  for(difficulty: string) {
    switch (difficulty) {
    case "easy":
      return Difficulty.Easy;
    case "normal":
      return Difficulty.Normal;
    case "hard":
      return Difficulty.Hard;
    default:
      return Difficulty.Normal;
    }
  }
};

export default class NPC extends Player {
  _id: string;
  ctx: NPCContext;
  shouldIncrementKillCount: boolean = true;

  constructor(ge: Engine, srv: Server) {
    const ctx = new NPCContext(ge);

    super(ge, srv, ctx);

    this._id = randomBase62(4);
    this.ctx = ctx;
    this.ctx.npc = this;
    this.ctx.start();

    this.info.nickname = (sample(firstNames) ?? "Never") + randomInt(99);
  }

  update(ge: Engine) {
    super.update(ge);

    const npcOrPlayers = this.ge.queryModelsByTag<Player>("Tofu");

    if (this.canCollide) {
      for (let npcOrPlayer of npcOrPlayers) {
        if (npcOrPlayer != this) {
          const collided = npcOrPlayer.canCollide && this.collider.collideTo(npcOrPlayer.collider);
          if (collided) {
            const oppositeV = npcOrPlayer.collide(this);
            if (oppositeV) {
              this.collide(npcOrPlayer, { collideV: oppositeV });
            }
          }
        }
      }
    }

    this.ctx.update(ge);
  }
}

class NPCContext implements PlayerDelegate, SettingObserver {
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
  difficulty = Difficulty.Normal;

  constructor(ge: Engine) {
    this.ge = ge;
    this.state = new DeadState();
    this.difficulty = Difficulty.for(this.ge.setting.difficulty);
    this.ge.setting.addObserver(this);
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

    const enemies = this.ge.queryModelsByTag<Player>("Tofu").filter((p) => p != this.npc && p.state != TofuState.Dead);
    if (this.enemies.length < enemies.length) {
      this.onEvent(Event.Encount, this.findTarget(enemies)!);
    }
    if (this.enemies.length > enemies.length) {
      const map = enemies.reduce((h, e) => {
        h[e.id] = e;
        return h;
      }, {} as Record<string, Player>);
      for (let enemy of this.enemies) {
        if (!map[enemy.id]) {
          this.onEvent(Event.Gone, enemy);
        }
      }
    }
    this.enemies = enemies;
  }

  changeState(next: State) {
    if (import.meta.env.VITE_DEBUG_NPC) {
      debugView.log(`[NPC-${this.npc.id}] ${this.state.constructor.name} -> ${next.constructor.name}`)
    }
    this.state.exit(this);
    this.state = next;
    this.state.entry(this);
  }

  onEvent(evt: Event, ...args: any[]) {
    if (import.meta.env.VITE_DEBUG_NPC) {
      debugView.log(`[NPC-${this.npc.id}] Event - ${evt}`)
    }
    this.evtQ.enqueue({ evt, args });
  }

  findTarget(enemies?: Player[]) {
    const _enemies = enemies || this.enemies;
    return _enemies.slice().sort((a, b) => {
      const distanceA = new Vector2(this.npc.modelMatrix[12], this.npc.modelMatrix[14]).distance(new Vector2(a.modelMatrix[12], a.modelMatrix[14]));
      const distanceB = new Vector2(this.npc.modelMatrix[12], this.npc.modelMatrix[14]).distance(new Vector2(b.modelMatrix[12], b.modelMatrix[14]));
      return distanceA - distanceB;
    })[0];
  }

  get id() {
    return this.npc._id;
  }

  useFixedDifficulty(difficulty: string) {
    this.difficulty = Difficulty.for(difficulty);
    this.ge.setting.removeObserver(this);
  }

  onSettingChange(setting: Setting, attribute: SettingAttribute) {
    if (attribute == "difficulty") {
      this.difficulty = Difficulty.for(setting.difficulty);
    }
  }

  onDestroy() {
    this.ge.setting.removeObserver(this);
  }

  onStart() {
    this.onEvent(Event.Start);
  }

  onRespawn() {
    this.onEvent(Event.Respawn);
  }

  onDamage(damage: number) {
    this.onEvent(Event.Damage, damage);
  }

  onApplyAbility() {
  }

  onDropAbility() {
  }

  onDead() {
    this.onEvent(Event.Dead);
  }

  onIncrementKillCount() {
  }

  moveVector(dt: number) {
    const v = this.moveDestination.clone().subtract(this.npc.position).normalize();
    const difficultyWeight = this.npc.ability.type == AbilityType.SpeedUp ? 1 : this.difficulty.speedWeight;
    v.normalize().scale(this.npc.speed * 0.5 * (dt / 1000) * this.speedWeight * difficultyWeight);
    return v;
  }

  shotVector(position: Vector3) {
    if (this.shotTarget) {
      this.autoFireElapsed += this.ge.dt;
      if (this.ge.config.autoFire.interval < this.autoFireElapsed) {
        this.autoFireElapsed = this.autoFireElapsed % this.ge.config.autoFire.interval;
        const v = this.shotTarget.clone().subtract(position);
        const angleBlur = 15 + ((1 - this.difficulty.shotAccuracy) * 60);
        v.rotateY([0, 0, 0], Math.sin(this.ge.now) * angleBlur * (1 - this.shotAccuracy));
        return v;
      }
    }
    return null;
  }

  isNotAttemptToMove() {
    return this.moveDestination.equals(this.npc.position);
  }

  didUpdateStatus() {}
  syncAbility() {}
  reloadSession() {}
}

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
    if (import.meta.env.VITE_DEBUG_NPC) {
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

    if (ctx.npc.shouldIncrementKillCount && ctx.npc.killer instanceof Player) {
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
    case Event.Start:
    case Event.Respawn:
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
      ctx.onEvent(Event.Encount, ctx.enemies[0]);
    }

    ctx.moveDestination = ctx.npc.queryStage().randomWalk(ctx.npc);
  }

  update(ctx: NPCContext) {
    const position = ctx.npc.position;
    position.y = ctx.npc.clampBuffer;

    if (2 > ctx.moveDestination.distance(position)) {
      ctx.moveDestination = ctx.npc.queryStage().randomWalk(ctx.npc);
    }

    return this;
  }

  onEvent(_ctx: NPCContext, evt: Event, ...args: any[]) {
    switch (evt) {
    case Event.Dead:
      return new DeadState();
    case Event.Encount:
      return new EncountState(args[0] as Player);
    }
    return this;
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
    case Event.Dead:
      return new DeadState();
    case Event.Gone:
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

  npcPosition(ctx: NPCContext) {
    const position = ctx.npc.position;
    position.y = ctx.npc.clampBuffer;
    return position;
  }

  targetPosition() {
    const position = this.target.position;
    position.y = this.target.clampBuffer;
    return position;
  }

  targetDistance(ctx: NPCContext) {
    return this.targetPosition().distance(this.npcPosition(ctx));
  }
}

class Encount_ChaseState extends State<EncountState> {
  entry(ctx: NPCContext) {
    ctx.shotAccuracy = 0.5;
    ctx.speedWeight = 0.8;
  }

  update(ctx: NPCContext) {
    ctx.moveDestination = this.parent.targetPosition();

    const distance = this.parent.targetDistance(ctx);
    if (5 > distance) {
      return new Encount_AttackState();
    }

    return this;
  }
}

class Encount_AttackState extends State<EncountState> {
  turnInterval: number = 0;

  entry(ctx: NPCContext) {
    ctx.shotAccuracy = 0.7;
    ctx.speedWeight = 0.7;
    ctx.moveDestination = this.zigzagWalk(ctx);
    this.turnInterval = this.nextTurnInterval();
  }

  update(ctx: NPCContext) {
    const distance = this.parent.targetDistance(ctx);
    if (10 < distance) {
      return new Encount_ChaseState();
    } else if (1 > distance) {
      ctx.moveDestination = this.zigzagWalk(ctx);
      this.turnInterval = this.nextTurnInterval();
      return this;
    }

    this.turnInterval -= ctx.ge.dt;
    if (0 > this.turnInterval) {
      ctx.moveDestination = this.zigzagWalk(ctx);
      this.turnInterval = this.nextTurnInterval();
    }

    if (40 > ctx.npc.life) {
      return new Encount_FallbackState();
    }

    const stage = ctx.npc.queryStage();
    if (stage.hasFallDown()) {
      const npcDistanceToFallDown = stage.distanceToFallDown(ctx.npc.position);
      const targetDistanceToFallDown = stage.distanceToFallDown(this.parent.target.position)
      if (npcDistanceToFallDown > targetDistanceToFallDown && 5 > stage.distanceToFallDown(this.parent.target.position)) {
        return new Encount_RammingState();
      }
    }

    return this;
  }

  zigzagWalk(ctx: NPCContext) {
    const npcPosition = ctx.npc.position;
    const v = new Vector3(5 + 5 * Math.random(), 0, 0).rotateY([0, 0, 0], Math.random() * 360);
    return v.add(new Vector3(npcPosition.x, ctx.npc.clampBuffer, npcPosition.z));
  }

  nextTurnInterval() {
    return 200 + 200 * Math.random();
  }
}

class Encount_RammingState extends State<EncountState> {
  turnInterval: number = 0;

  entry(ctx: NPCContext) {
    ctx.shotAccuracy = 0.1;
    ctx.speedWeight = 1.0;
    ctx.moveDestination = this.parent.targetPosition();
  }

  update(ctx: NPCContext) {
    const stage = ctx.npc.queryStage();
    const npcDistanceToFallDown = stage.distanceToFallDown(ctx.npc.position);
    const targetDistanceToFallDown = stage.distanceToFallDown(this.parent.target.position)
    if (npcDistanceToFallDown < targetDistanceToFallDown) {
      return new Encount_AttackState();
    }

    this.turnInterval -= ctx.ge.dt;
    if (0 > this.turnInterval) {
      ctx.moveDestination = this.parent.targetPosition();
      this.turnInterval = this.nextTurnInterval();
    }

    return this;
  }

  nextTurnInterval() {
    return 125;
  }
}

class Encount_FallbackState extends State<EncountState> {
  turnInterval: number = 0;

  entry(ctx: NPCContext) {
    ctx.shotAccuracy = 0.3;
    ctx.speedWeight = 1;
    ctx.moveDestination = this.fallbackPosition(ctx);
    this.turnInterval = this.nextTurnInterval();
  }

  update(ctx: NPCContext) {
    if (2 > ctx.moveDestination.distance(this.parent.npcPosition(ctx))) {
      ctx.moveDestination = this.fallbackPosition(ctx);
      this.turnInterval = this.nextTurnInterval();
    }

    this.turnInterval -= ctx.ge.dt;
    if (0 > this.turnInterval) {
      ctx.moveDestination = this.fallbackPosition(ctx);
      this.turnInterval = this.nextTurnInterval();
    }

    if (50 < ctx.npc.life) {
      return new Encount_AttackState();
    }

    return this;
  }

  fallbackPosition(ctx: NPCContext) {
    const targetPosition = this.parent.targetPosition();

    return [...new Array(10)].map(() => ctx.npc.queryStage().randomWalk(ctx.npc)).sort((a, b) => {
      return b.distance(targetPosition) - a.distance(targetPosition);
    }).slice(0, 5).sort((a, b) => {
      return b.distance([0, 0, 0]) - a.distance([0, 0, 0]);
    })[0];
  }

  nextTurnInterval() {
    return 500 + 500 * Math.random();
  }
}
