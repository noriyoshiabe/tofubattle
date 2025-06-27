import { Vector3, Matrix4, Vector2 } from "./Matrix";
import Engine from './Engine';
import Tofu, { State2Number, LIFE_MAX } from './Tofu';
import type { State } from './Tofu';
import Shot from './Shot';
import { PacketType, StatusPacket, ProfilePacket, CollideVPacket, DamagePacket,
  AbilityPacket, KilledPacket, KillCountPacket } from './Packet';
import Stage from "./Stage";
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

export interface PlayerObserver {
  onPlayerStateChange?(player: Player): void;
  onPlayerMove?(player: Player): void;
  onPlayerStop?(player: Player): void;
};

const ENTRANCE_Y = 15;
const ENTRANCE_GRAVITY_V = -1;

export default class Player extends Tofu implements SettingObserver, ServerObserver, StageActor {
  shot: Shot;
  srv: Server;
  recoveryTime: number = 0;
  fireSequence: number = 0;
  lastPosition: Vector3;
  gravityV: number = 0;
  clampBuffer: number = 0.5;
  collideV: Vector3 = new Vector3();
  collidedBy: Tofu | null = null;
  _observers: Array<PlayerObserver> = [];
  killer: Tofu | null = null;
  stopped: boolean = false;

  constructor(ge: Engine, srv: Server, stage: Stage, shot: Shot) {
    super(ge, stage);

    this.shot = shot;

    this.srv = srv;
    this.srv.addObserver(this);

    this.lastPosition = this.modelMatrix.translation();

    this.ge.camera.follow(this);

    this.info.nickname = this.ge.setting.nickname;
    this.hue = this.ge.setting.color;

    this.ge.setting.addObserver(this);

    this.ability.type = Session.current.ability.type;
    this.ability.timeLeft = Session.current.ability.timeLeft;
    this.killCount = Session.current.killCount;
  }

  destroy() {
    this.srv.removeObserver(this);
    this.ge.setting.removeObserver(this);
  }

  addObserver(ob: PlayerObserver) {
    this._observers.push(ob);
  }

  removeObserver(ob: PlayerObserver) {
    this._observers = this._observers.filter((o) => o !== ob);
  }

  onSettingChange(setting: Setting, attribute: SettingAttribute) {
    switch (attribute) {
    case "nickname":
      this.info.nickname = setting.nickname;
      this.srv.broadcast(this.makeProfilePacket());
      break;
    case "color":
      this.hue = setting.color;
      this.srv.broadcast(this.makeProfilePacket());
      break;
    }
  }

  get id() {
    return this.srv.id;
  }

  start() {
    this.ready = true;
    this.gravityV = ENTRANCE_GRAVITY_V;
    this.modelMatrix[13] = ENTRANCE_Y + this.stage.yOffsetAccordingToXZ(this.position);
    this.changeState("alive");
    this.srv.broadcast(this.makeStatusPacket());
    this.ranking.updateRank();
  }

  respawn() {
    this.life = LIFE_MAX;
    this.killer = null;
    this.gravityV = ENTRANCE_GRAVITY_V;
    this.modelMatrix[13] = ENTRANCE_Y + this.stage.yOffsetAccordingToXZ(this.position);
    this.changeState("alive");
    this.srv.broadcast(this.makeStatusPacket());
  }

  changeState(next: State) {
    this.state = next;
    this.stateChangedAt = this.ge.now;
    this._observers.forEach((o) => o.onPlayerStateChange?.(this));
  }

  moveTo(position: Vector3) {
    this.modelMatrix = Matrix4.fromTranslation(position);
    this.lastPosition = this.modelMatrix.translation();
  }

  endamage(damage: number, shooter: Tofu | null) {
    if (!this.ready || this.state == "dead" || this.state == "dying") {
      return;
    }

    this.life -= damage;

    if (0 >= this.life) {
      this.changeState("dying");
      this.killer = shooter;
    }
    else if (this.state == "alive") {
      this.changeState("damage");
    }

    this.damageDisplay.value = damage;
    this.damage = damage;

    this.srv.broadcast(this.makeStatusPacket());
    this.srv.broadcast(DamagePacket.encode(damage));
  }

  collide(enemy: Enemy, option: { collideV?: Vector3 } = {}) {
    if (this.ability.type != AbilityType.Shield || enemy.ability.type == AbilityType.Shield) {
      if (option.collideV) {
        this.collideV = option.collideV;
      } else {
        let v = this.position.subtract(enemy.position);
        if (v.isZero()) {
          v = Vector3.random(1.5);
          v.y = 0;
        } else {
          v.y = 0;
          v.normalize();
          v.scale(1.5);
          v.rotateY([0, 0, 0], Math.random() * 30 - 15);
        }
        this.collideV = v;
      }
    }

    if (this.ability.type != AbilityType.Shield) {
      this.dropAbility();
    }

    this.collidedBy = enemy;
  }

  applyAbility(type: number) {
    this.dropAbility();

    this.ability.type = type;
    this.ability.resetTimeLeft();
    this.ability.obtained = true;
    this.srv.broadcast(this.makeAbilityPacket(true));

    this.saveSesstion();
  }

  dropAbility() {
    if (this.ability.type != AbilityType.None) {
      const items = this.ge.queryModel(Items);
      items.feed(this.position, this.ability.type);

      this.ability.type = AbilityType.None;
      this.ability.timeLeft = 0;
      this.srv.broadcast(this.makeAbilityPacket());

      this.saveSesstion();
    }
  }

  saveSesstion() {
    Session.current.ability.type = this.ability.type;
    Session.current.ability.timeLeft = this.ability.timeLeft;
    Session.current.killCount = this.killCount;
    Session.save();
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

  fire(from: Vector3, to: Vector3) {
    to = this.adjustFireYCoodinate(from, to);

    this.shot.fire(from, to, this.id, this.shotSpeed);

    if (this.ability.type == AbilityType.ShotGun) {
      this.shot.fire(from, to.clone().rotateY(from, -15), this.id, this.shotSpeed);
      this.shot.fire(from, to.clone().rotateY(from,  15), this.id, this.shotSpeed);
    }
  }

  adjustFireYCoodinate(from: Vector3, to: Vector3) {
    const enemy = this.nearestSightEnemy(from, to);
    if (enemy) {
      const n = enemy.position.subtract(from).normalize();
      to.y = n.add(from).y;
    }
    return to;
  }

  nearestSightEnemy(from: Vector3, to: Vector3) {
    const vs = new Vector2(to.x, to.z).subtract([from.x, from.z]);
    let target: Enemy | null = null;

    const enemies = this.ge.queryModels(Enemy);
    for (let enemy of enemies) {
      if (enemy.ready && enemy.state != "dead") {
        const position = enemy.position;
        const ve = new Vector2(position.x, position.z).subtract([from.x, from.z]);
        enemy.extra["PlayerShotAngle"] = ve.angle(vs);
        if (!target) {
          target = enemy;
        } else {
          if (enemy.extra["PlayerShotAngle"] < target.extra["PlayerShotAngle"]) {
            target = enemy;
          }
        }
      }
    }

    return target;
  }

  makeStatusPacket() {
    return StatusPacket.encode(this.modelMatrix, this.life, State2Number[this.state]);
  }

  makeProfilePacket() {
    return ProfilePacket.encode(this.info.nickname, this.hue);
  }

  makeAbilityPacket(obtained: boolean = false) {
    return AbilityPacket.encode(this.ability.type, this.ability.timeLeft, obtained);
  }

  makeKillCountPacket({silent} = { silent: false }) {
    return KillCountPacket.encode(this.killCount, silent);
  }

  update({dt, now}: Engine) {
    super.update(this.ge);

    let needNotify = false;

    switch (this.state) {
    case "alive":
      if (this.ge.config.autoRecovery.enable) {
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
    case "damage":
      if (50 < now - this.stateChangedAt) {
        this.changeState("alive");
        needNotify = true;
      }
      break;
    case "dying":
      if (1500 < now - this.stateChangedAt) {
        this.changeState("dead");
        needNotify = true;

        this.dropAbility();

        const items = this.ge.queryModel(Items);
        items.feed(this.position, AbilityType.None);

        if (this.killer instanceof Enemy) {
          this.srv.unicast(this.killer.id, KilledPacket.encode());
        }
      }
      break;
    case "dead":
      break;
    }

    if (!this.collideV.isZero()) {
      const position = this.position.add(this.collideV);
      this.stage.clampPosition(this, position);
      this.modelMatrix = Matrix4.fromTranslation(position);
      needNotify = true;

      const sub = this.collideV.clone().scale(dt / 200);
      this.collideV.subtract(sub);
      if (1 > this.collideV.magnitude()) {
        this.collideV = new Vector3();
      }
    } else {
      let v = this.ge.controller.moveVectorForKeyboard();
      if (!v.isZero()) {
        v.scale(this.speed * 0.5 * (dt / 1000));
        const position = this.position.add(v);
        this.stage.clampPosition(this, position);
        this.modelMatrix = Matrix4.fromTranslation(position);
        needNotify = true;
      }

      v = this.ge.controller.moveVectorForPad();
      if (!v.isZero()) {
        const maxDistance = this.speed * 0.5 * (dt / 1000);
        v.scale(maxDistance);
        const position = this.position.add(v);
        this.stage.clampPosition(this, position);
        this.modelMatrix = Matrix4.fromTranslation(position);
        needNotify = true;
      }
    }

    if (this.ready && this.state != "dead") {
      const position = this.stage.applyGravity(this, this.position);
      if (position.y != this.lastPosition.y) {
        this.modelMatrix = Matrix4.fromTranslation(position);
        needNotify = true;

        if (this.stage.isOutOfStage(position)) {
          if (!this.killer && this.collidedBy) {
            this.killer = this.collidedBy;
          }
          this.collidedBy = null;

          this.dropAbility();
          this.changeState("dead");
        }
      } else {
        if (this.collideV.isZero()) {
          this.collidedBy = null;
        }
      }
    }

    const position = this.position;

    if (this.state != "dead") {
      let seq = this.ge.controller.keys["Space"];
      if (seq && seq != this.fireSequence) {
        this.fireSequence = seq;
        let v = this.ge.controller.shotVectorForMouse(position);
        this.fire(position, v.add(position));
      }

      seq = this.ge.controller.padR.seq;
      if (this.ge.controller.padR.inTouch && seq != this.fireSequence) {
        this.fireSequence = seq;
        const v = this.ge.controller.shotVectorForPad();
        this.fire(position, v.add(position));
      }
    }

    if (!position.equals(this.lastPosition)) {
      this.lastPosition = position;
      this._observers.forEach((o) => o.onPlayerMove?.(this));
      this.stopped = false;
    } else {
      if (!this.stopped && !this.ge.controller.padL.inTouch) {
        this._observers.forEach((o) => o.onPlayerStop?.(this));
        this.stopped = true;
      }
    }

    this.collider.transform = this.modelMatrix;

    if (needNotify) {
      this.srv.broadcast(this.makeStatusPacket());
    }

    if (this.ability.type != AbilityType.None) {
      if (this.ability.syncTimeLeft) {
        this.srv.broadcast(this.makeAbilityPacket());
        this.saveSesstion();
      }
    }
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
      if (this.collideV.isZero()) {
        const enemies = this.ge.queryModel(Enemies);
        const enemy = enemies.enemies[peer.id];
        if (enemy) {
          this.collide(enemy, { collideV: CollideVPacket.decode(message.data) });
        }
      }
      break;
    case PacketType.Killed:
      this.killCount++;
      this.killCountUpdatedAt = this.ge.now;
      this.killCountDisplay.value = this.killCount;
      this.ranking.updateRank();
      this.saveSesstion();
      this.srv.broadcast(this.makeKillCountPacket());
      break;
    }
  }

  onServerConnectedPeer(_: Server, peer: Peer) {
    this.srv.unicast(peer.id, this.makeStatusPacket());
    this.srv.unicast(peer.id, this.makeProfilePacket());
    this.srv.unicast(peer.id, this.makeAbilityPacket());
    this.srv.unicast(peer.id, this.makeKillCountPacket({ silent: true }));
  }
}
