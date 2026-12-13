import { Vector3, Matrix4, Vector2 } from "./Matrix";
import Engine from "./Engine";
import Tofu, { TofuState, LIFE_MAX } from "./Tofu";
import Shot, { BulletType } from "./Shot";
import { PacketType, StatusPacket, ProfilePacket, CollideVPacket, DamagePacket,
  AbilityPacket, KilledPacket, KillCountPacket } from "./Packet";
import type { StageActor } from "./Stage";
import Setting from "./Setting";
import type { SettingAttribute, SettingObserver } from "./Setting";
import Peer from "./Peer";
import Server from "./Server";
import type { ServerObserver, Message } from "./Server";
import { Items } from "./Item";
import { AbilityType } from "./Ability";
import Session from "./Session";
import Enemy, { Enemies } from "./Enemy";
import NPC from "./NPC";

export interface PlayerObserver {
  onPlayerStateChange?(player: Player): void;
  onPlayerMove?(player: Player): void;
  onPlayerStop?(player: Player): void;
  onPlayerIncrementKillCount?(player: Player): void;
};

export interface PlayerDelegate {
  id: string;
  onDestroy(): void;
  onStart(): void;
  onRespawn(): void;
  onDamage(damage: number): void;
  onApplyAbility(): void;
  onDropAbility(): void;
  onDead(): void;
  onIncrementKillCount(): void;
  moveVector(dt: number): Vector3;
  shotVector(position: Vector3): Vector3 | null;
  isNotAttemptToMove(): boolean;
  didUpdateStatus(): void;
  syncAbility(): void;
  reloadSession(): void;
}

const ENTRANCE_Y = 15;
const ENTRANCE_GRAVITY_V = -1;

export default class Player extends Tofu implements StageActor {
  recoveryTime: number = 0;
  lastPosition: Vector3;
  gravityV: number = 0;
  reverseGravity: boolean = false;
  clampBuffer: number = 0.5;
  collideV: Vector3 = new Vector3();
  collidedBy: Tofu | null = null;
  collidedAt: number = 0;
  _observers: Array<PlayerObserver> = [];
  killer: Tofu | null = null;
  stopped: boolean = false;
  delegate: PlayerDelegate;

  constructor(ge: Engine, srv: Server, delegate?: PlayerDelegate) {
    super(ge);

    this.lastPosition = this.modelMatrix.translation();
    this.delegate = delegate || new HumanPlayerDelegate(this, srv);
  }

  destroy() {
    this.delegate.onDestroy();
  }

  addObserver(ob: PlayerObserver) {
    this._observers.push(ob);
  }

  removeObserver(ob: PlayerObserver) {
    this._observers = this._observers.filter((o) => o !== ob);
  }

  get id() {
    return this.delegate.id;
  }

  start() {
    this.ready = true;
    this.gravityV = ENTRANCE_GRAVITY_V;
    this.modelMatrix[13] = ENTRANCE_Y + this.queryStage().yOffsetAccordingToXZ(this.position);
    this.changeState(TofuState.Alive);
    this.ranking.updateRank();
    this.delegate.onStart();
  }

  exit() {
    this.gravityV = ENTRANCE_GRAVITY_V;
    this.reverseGravity = true;
    this.info.stickToScreenEdge = false;
  }

  finish() {
    this.ready = false;
    this.state = TofuState.Dead;
    this.killer = null;
    this.life = LIFE_MAX;
    this.gravityV = 0;
    this.reverseGravity = false;
    this.info.stickToScreenEdge = true;
  }

  respawn() {
    this.life = LIFE_MAX;
    this.killer = null;
    this.gravityV = ENTRANCE_GRAVITY_V;
    this.modelMatrix[13] = ENTRANCE_Y + this.queryStage().yOffsetAccordingToXZ(this.position);
    this.changeState(TofuState.Alive);
    this.delegate.onRespawn();
  }

  changeState(next: TofuState) {
    this.state = next;
    this.stateChangedAt = this.ge.now;
    this._observers.forEach((o) => o.onPlayerStateChange?.(this));
  }

  moveTo(position: Vector3) {
    this.modelMatrix = Matrix4.fromTranslation(position);
    this.lastPosition = this.modelMatrix.translation();
  }

  moveToCenter() {
    const center = new Vector3(0, 0, 0);
    center.y = this.queryStage().yOffsetAccordingToXZ(center);
    this.moveTo(center);
  }

  endamage(damage: number, shooter: Tofu | null) {
    if (!this.ready || this.state == TofuState.Dead || this.state == TofuState.Dying) {
      return;
    }

    this.life -= damage;

    if (0 >= this.life) {
      this.changeState(TofuState.Dying);
      this.killer = shooter;
    }
    else if (this.state == TofuState.Alive) {
      this.changeState(TofuState.Damage);
    }

    this.damageDisplay.value = damage;
    this.damage = damage;

    this.delegate.onDamage(damage);
  }

  collide(another: Tofu, option: { collideV?: Vector3 } = {}) {
    const affectV = this.ability.type != AbilityType.Shield || another.ability.type == AbilityType.Shield;
    let oppositeV: Vector3 | null = null;

    if (option.collideV) {
      if (affectV) {
        this.collideV = option.collideV;
      }
    } else {
      let v = this.position.subtract(another.position);
      if (v.isZero()) {
        v = Vector3.random(1.5);
        v.y = 0;
      } else {
        v.y = 0;
        v.normalize();
        v.scale(1.5);
        v.rotateY([0, 0, 0], Math.random() * 30 - 15);
      }

      if (affectV) {
        this.collideV = v;
      }

      oppositeV = v.clone().rotateY([0, 0, 0], 180 + Math.random() * 30 - 15);
    }

    if (this.ability.type != AbilityType.Shield) {
      this.dropAbility();
    }

    if (affectV) {
      this.collidedBy = another;
      this.collidedAt = this.ge.now;
    }

    return oppositeV;
  }

  applyAbility(type: AbilityType) {
    this.dropAbility();

    this.ability.type = type;
    this.ability.resetTimeLeft();
    this.ability.obtained = true;

    this.delegate.onApplyAbility();
  }

  dropAbility() {
    if (this.ability.type != AbilityType.None) {
      const items = this.ge.queryModel(Items);
      items.feed(this.position, this.ability.type);

      this.ability.type = AbilityType.None;
      this.ability.timeLeft = 0;

      this.delegate.onDropAbility();
    }
  }

  get speed() {
    switch (this.ability.type) {
    case AbilityType.SpeedDown:
      return this.ge.config.player.speed.down;
    case AbilityType.SpeedUp:
      return this.ge.config.player.speed.up;
    default:
      return this.ge.config.player.speed.default;
    }
  }

  get shotSpeed() {
    switch (this.ability.type) {
    case AbilityType.SpeedDown:
      return this.ge.config.shot.speed.down;
    case AbilityType.SpeedUp:
      return this.ge.config.shot.speed.up;
    default:
      return this.ge.config.shot.speed.default;
    }
  }

  get bulletType() {
    switch (this.ability.type) {
    case AbilityType.Magnum:
      return BulletType.Magnum;
    default:
      return BulletType.Normal;
    }
  }

  fire(from: Vector3, to: Vector3) {
    to = this.adjustFireYCoodinate(from, to);

    const shot = this.ge.queryModel(Shot);
    shot.fire(from, to, this.id, this.shotSpeed, this.bulletType);

    if (this.ability.type == AbilityType.ShotGun) {
      shot.fire(from, to.clone().rotateY(from, -15), this.id, this.shotSpeed, this.bulletType);
      shot.fire(from, to.clone().rotateY(from,  15), this.id, this.shotSpeed, this.bulletType);
    }
  }

  adjustFireYCoodinate(from: Vector3, to: Vector3) {
    const target = this.nearestSightTarget(from, to);
    if (target) {
      const n = target.position.subtract(from).normalize();
      to.y = n.add(from).y;
    }
    return to;
  }

  nearestSightTarget(from: Vector3, to: Vector3) {
    const vs = new Vector2(to.x, to.z).subtract([from.x, from.z]);
    let target: Tofu | null = null;

    let candidates = (this.ge.queryModels(Enemy) as Tofu[]).concat(this.ge.queryModels(NPC));
    for (let candidate of candidates) {
      if (candidate.ready && candidate.state != TofuState.Dead) {
        const position = candidate.position;
        const ve = new Vector2(position.x, position.z).subtract([from.x, from.z]);
        candidate.extra["PlayerShotAngle"] = ve.angle(vs);
        if (!target) {
          target = candidate;
        } else {
          if (candidate.extra["PlayerShotAngle"] < target.extra["PlayerShotAngle"]) {
            target = candidate;
          }
        }
      }
    }

    return target;
  }

  incrementKillCount() {
    this.killCount++;
    this.killCountUpdatedAt = this.ge.now;
    this.killCountDisplay.value = this.killCount;
    this.ranking.updateRank();
    this.delegate.onIncrementKillCount();
    this._observers.forEach((o) => o.onPlayerIncrementKillCount?.(this));
  }

  update({dt, now}: Engine) {
    super.update(this.ge);

    let needNotify = false;

    switch (this.state) {
    case TofuState.Alive:
      if (this.ability.type == AbilityType.AutoRecovery) {
        this.recoveryTime += dt;
        if (this.ge.config.autoRecovery.interval < this.recoveryTime) {
          const prevLife = this.life;
          this.life++;
          this.life = Math.min(this.life, LIFE_MAX);
          this.recoveryTime = this.recoveryTime % this.ge.config.autoRecovery.interval;
          if (prevLife != this.life) {
            needNotify = true;
          }
        }
      }
      break;
    case TofuState.Damage:
      if (50 < now - this.stateChangedAt) {
        this.changeState(TofuState.Alive);
        needNotify = true;
      }
      break;
    case TofuState.Dying:
      if (1500 < now - this.stateChangedAt) {
        this.changeState(TofuState.Dead);
        needNotify = true;

        this.dropAbility();

        const items = this.ge.queryModel(Items);
        items.feed(this.position, AbilityType.None);

        this.delegate.onDead();
      }
      break;
    case TofuState.Dead:
      break;
    }

    const stage = this.queryStage();

    if (!this.collideV.isZero()) {
      const position = this.position.add(this.collideV);
      stage.clampPosition(this, position);
      this.modelMatrix = Matrix4.fromTranslation(position);
      needNotify = true;

      const sub = this.collideV.clone().scale(dt / 200);
      this.collideV.subtract(sub);
      if (1 > this.collideV.magnitude()) {
        this.collideV = new Vector3();
      }
    } else {
      const v = this.delegate.moveVector(dt);
      if (!v.isZero()) {
        const position = this.position.add(v);
        stage.clampPosition(this, position);
        this.modelMatrix = Matrix4.fromTranslation(position);
        needNotify = true;
      }
    }

    if (this.ready && this.state != TofuState.Dead) {
      let position = this.position;
      const prevY = position.y;
      position = stage.applyGravity(this, position);
      if (position.y != prevY) {
        this.modelMatrix = Matrix4.fromTranslation(position);
        needNotify = true;

        if (stage.isOutOfStage(position)) {
          if (!this.killer && this.collidedBy) {
            this.killer = this.collidedBy;
            const items = this.ge.queryModel(Items);
            items.feed(position, AbilityType.None);
          }
          this.collidedBy = null;

          this.dropAbility();
          this.changeState(TofuState.Dead);

          this.delegate.onDead();
        }
      } else {
        if (this.collideV.isZero() && 100 < this.ge.now - this.collidedAt) {
          this.collidedBy = null;
        }
      }
    }

    const position = this.position;

    if (this.state != TofuState.Dead) {
      const v = this.delegate.shotVector(position);
      if (v != null) {
        this.fire(position, v.add(position));
      }
    }

    if (!position.equals(this.lastPosition)) {
      this.lastPosition = position;
      this._observers.forEach((o) => o.onPlayerMove?.(this));
      this.stopped = false;
    } else {
      if (!this.stopped && this.delegate.isNotAttemptToMove()) {
        this._observers.forEach((o) => o.onPlayerStop?.(this));
        this.stopped = true;
      }
    }

    if (needNotify) {
      this.delegate.didUpdateStatus();
    }

    if (this.ability.sync) {
      this.delegate.syncAbility();
    }
  }
}

class HumanPlayerDelegate implements PlayerDelegate, ServerObserver, SettingObserver {
  ge: Engine;
  player: Player;
  srv: Server;
  fireSequence: number = 0;

  constructor(player: Player, srv: Server) {
    this.ge = player.ge;
    this.player = player;

    this.srv = srv;
    this.srv.addObserver(this);

    this.ge.camera.follow(this.player);

    this.player.info.nickname = this.ge.setting.nickname;
    this.player.hue = this.ge.setting.color;

    this.ge.setting.addObserver(this);

    this.loadSession();
  }

  get id() {
    return Session.clientId;
  }

  loadSession() {
    if (Session.current) {
      this.player.ability.type = Session.current.ability.type;
      this.player.ability.timeLeft = Session.current.ability.timeLeft;
      this.player.killCount = Session.current.killCount;
      this.player.killCountUpdatedAt = Session.current.killCountUpdatedAt;
    }
  }

  reloadSession() {
    this.loadSession();
  }

  saveSesstion() {
    if (Session.current) {
      Session.current.ability.type = this.player.ability.type;
      Session.current.ability.timeLeft = this.player.ability.timeLeft;
      Session.current.killCount = this.player.killCount;
      Session.current.killCountUpdatedAt = this.player.killCountUpdatedAt;
      Session.save();
    }
  }

  makeStatusPacket() {
    return StatusPacket.encode(this.player.modelMatrix, this.player.life, this.player.state);
  }

  makeProfilePacket() {
    return ProfilePacket.encode(Setting.limitNickname(this.player.info.nickname), this.player.hue);
  }

  makeAbilityPacket(obtained: boolean = false) {
    return AbilityPacket.encode(this.player.ability.type, this.player.ability.timeLeft, obtained);
  }

  makeKillCountPacket({silent} = { silent: false }) {
    return KillCountPacket.encode(this.player.killCount, silent);
  }

  onDestroy() {
    this.srv.removeObserver(this);
    this.ge.setting.removeObserver(this);
  }

  onStart() {
    this.srv.broadcast(this.makeStatusPacket());
  }

  onRespawn() {
    this.srv.broadcast(this.makeStatusPacket());
  }

  onDamage(damage: number) {
    this.srv.broadcast(this.makeStatusPacket());
    this.srv.broadcast(DamagePacket.encode(damage));
  }

  onApplyAbility() {
    this.srv.broadcast(this.makeAbilityPacket(true));
    this.saveSesstion();
  }

  onDropAbility() {
    this.srv.broadcast(this.makeAbilityPacket());
    this.saveSesstion();
  }

  onDead() {
    if (this.player.killer instanceof Enemy) {
      this.srv.unicast(this.player.killer.id, KilledPacket.encode(Session.deviceIdHash));
    }
    if (this.player.killer instanceof NPC && this.player.killer.shouldIncrementKillCount) {
      this.player.killer.incrementKillCount();
    }
  }

  onIncrementKillCount() {
    this.saveSesstion();
  }

  moveVector(dt: number) {
    let v = this.ge.controller.moveVectorForKeyboard();
    if (!v.isZero()) {
      v.scale(this.player.speed * 0.5 * (dt / 1000));
    } else {
      v = this.ge.controller.moveVectorForPad();
      if (!v.isZero()) {
        const maxDistance = this.player.speed * 0.5 * (dt / 1000);
        v.scale(maxDistance);
      }
    }
    return v;
  }

  shotVector(position: Vector3) {
    let seq = this.ge.controller.fireSeq;
    if (this.ge.controller.firing && seq != this.fireSequence) {
      this.fireSequence = seq;
      return this.ge.controller.shotVectorForMouse(position);
    }

    seq = this.ge.controller.padR.seq;
    if (this.ge.controller.padR.inTouch && seq != this.fireSequence) {
      this.fireSequence = seq;
      return this.ge.controller.shotVectorForPad();
    }

    return null;
  }

  isNotAttemptToMove() {
    return !this.ge.controller.padL.inTouch;
  }

  didUpdateStatus() {
    this.srv.broadcast(this.makeStatusPacket());
  }

  syncAbility() {
    this.srv.broadcast(this.makeAbilityPacket());
    this.saveSesstion();
  }

  onServerPeerMessage(_: Server, peer: Peer, message: Message) {
    switch (message.type) {
    case PacketType.StatusInquiry:
      this.srv.unicast(peer.id, this.makeStatusPacket());
      break;
    case PacketType.ProfileInquiry:
      this.srv.unicast(peer.id, this.makeProfilePacket());
      break;
    case PacketType.AbilityInquiry:
      this.srv.unicast(peer.id, this.makeAbilityPacket());
      break;
    case PacketType.CollideV:
      if (this.player.collideV.isZero()) {
        const enemies = this.ge.queryModel(Enemies);
        const enemy = enemies.enemies[peer.id];
        if (enemy) {
          this.player.collide(enemy, { collideV: CollideVPacket.decode(message.data) });
        }
      }
      break;
    case PacketType.Killed:
      {
        const hash = KilledPacket.decode(message.data);
        if (Session.deviceIdHash != hash) {
          this.player.incrementKillCount();
          this.saveSesstion();
          this.srv.broadcast(this.makeKillCountPacket());
        }
      }
      break;
    }
  }

  onServerConnectedPeer(_: Server, peer: Peer) {
    this.srv.unicast(peer.id, this.makeStatusPacket());
    this.srv.unicast(peer.id, this.makeProfilePacket());
    this.srv.unicast(peer.id, this.makeAbilityPacket());
    this.srv.unicast(peer.id, this.makeKillCountPacket({ silent: true }));
  }

  onSettingChange(setting: Setting, attribute: SettingAttribute) {
    switch (attribute) {
    case "nickname":
      this.player.info.nickname = setting.nickname;
      this.srv.broadcast(this.makeProfilePacket());
      break;
    case "color":
      this.player.hue = setting.color;
      this.srv.broadcast(this.makeProfilePacket());
      break;
    }
  }
}
