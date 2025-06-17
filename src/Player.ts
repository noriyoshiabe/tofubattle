import { Vector3, Matrix4 } from "./Matrix";
import Engine from './Engine';
import Tofu, { State2Number, LIFE_MAX } from './Tofu';
import type { State } from './Tofu';
import Shot from './Shot';
import { PacketType, StatusPacket, ProfilePacket, CollideVPacket, DamagePacket,
  AbilityPacket, KilledPacket, KillCountPacket } from './Packet';
import Stage from './Stage';
import { Setting } from "./Setting";
import type { SettingAttribute, SettingObserver } from "./Setting";
import Peer from "./Peer";
import Server from "./Server";
import type { ServerObserver, Message } from "./Server";
import { Items } from "./Item";
import { AbilityType } from "./Ability";
import Session from "./Session";
import Enemy from "./Enemy";

export interface PlayerObserver {
  onPlayerStateChange?(player: Player): void;
  onPlayerMove?(player: Player): void;
  onPlayerStop?(player: Player): void;
};

export default class Player extends Tofu implements SettingObserver, ServerObserver {
  shot: Shot;
  stage: Stage;
  srv: Server;
  recoveryTime: number = 0;
  autoRecovery: boolean = true;
  autoRecoveryInterval: number = 200;
  fireSequence: number = 0;
  _speed: number = 50;
  _shotSpeed: number = 50;
  lastPosition: Vector3;
  entranceV: Vector3 = new Vector3([0, -15, 0]);
  collideV: Vector3 = new Vector3();
  _observers: Array<PlayerObserver> = [];
  killer: Tofu | null = null;
  stopped: boolean = false;

  constructor(ge: Engine, srv: Server, stage: Stage, shot: Shot) {
    super(ge);

    this.stage = stage;
    this.shot = shot;

    this.srv = srv;
    this.srv.addObserver(this);

    this.modelMatrix.translate([0, 15, 0]);
    this.lastPosition = this.modelMatrix.translation();

    this.ge.camera.follow(this);

    this.info.nickname = this.ge.setting.nickname;
    this.hue = this.ge.setting.color;
    this._speed = this.ge.setting.playerSpeed;
    this._shotSpeed = this.ge.setting.shotSpeed;
    this.autoRecovery = this.ge.setting.autoRecovery;
    this.autoRecoveryInterval = this.ge.setting.autoRecoveryInterval;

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
    case "playerSpeed":
      this._speed = setting.playerSpeed;
      break;
    case "shotSpeed":
      this._shotSpeed = setting.shotSpeed;
      break;
    case "autoRecovery":
      this.autoRecovery = setting.autoRecovery;
      break;
    case "autoRecoveryInterval":
      this.autoRecoveryInterval = setting.autoRecoveryInterval;
      break;
    }
  }

  get id() {
    return this.srv.id;
  }

  start() {
    this.ready = true;
    this.changeState("alive");
    this.srv.broadcast(this.makeStatusPacket());
    this.ranking.updateRank();
  }

  respawn() {
    this.life = LIFE_MAX;
    this.entranceV = new Vector3([0, -15, 0]);
    this.modelMatrix.translate([0, 15, 0]);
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

  collide(from: Vector3) {
    let v = this.position.subtract(from);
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
    this.dropAbility();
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
      return this._speed * 0.3;
    case AbilityType.SpeedUp:
      return this._speed * 1.5;
    default:
      return this._speed;
    }
  }

  get shotSpeed() {
    switch (this.ability.type) {
    case AbilityType.SpeedDown:
      return this._shotSpeed * 0.3;
    case AbilityType.SpeedUp:
      return this._shotSpeed * 1.5;
    default:
      return this._shotSpeed;
    }
  }

  fire(from: Vector3, to: Vector3) {
    this.shot.fire(from, to, this.id, this.shotSpeed);

    if (this.ability.type == AbilityType.ShotGun) {
      this.shot.fire(from, to.clone().rotateY(from, -15), this.id, this.shotSpeed);
      this.shot.fire(from, to.clone().rotateY(from,  15), this.id, this.shotSpeed);
    }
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
      if (this.autoRecovery) {
        this.recoveryTime += dt;
        if (this.autoRecoveryInterval < this.recoveryTime) {
          const prevLife = this.life;
          this.life++;
          this.life = Math.min(this.life, LIFE_MAX);
          this.recoveryTime = this.recoveryTime % this.autoRecoveryInterval;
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

        const items = this.ge.queryModel(Items);
        items.feed(this.position, this.ability.type);

        this.ability.type = AbilityType.None;
        this.ability.timeLeft = 0;
        this.srv.broadcast(this.makeAbilityPacket());

        this.saveSesstion()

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
      this.stage.clampPosition(position);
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
        this.stage.clampPosition(position);
        this.modelMatrix = Matrix4.fromTranslation(position);
        needNotify = true;
      }

      v = this.ge.controller.moveVectorForPad();
      if (!v.isZero()) {
        const maxDistance = this.speed * 0.5 * (dt / 1000);
        v.scale(maxDistance);
        const position = this.position.add(v);
        this.stage.clampPosition(position);
        this.modelMatrix = Matrix4.fromTranslation(position);
        needNotify = true;
      }

      if (this.ready && !this.entranceV.isZero()) {
        const v = this.entranceV.clone().scale(dt / 200);
        const position = this.position.add(v);
        this.stage.clampPosition(position);
        this.modelMatrix = Matrix4.fromTranslation(position);
        if (position.y != this.lastPosition.y) {
          needNotify = true;
        } else {
          this.entranceV.assign(0, 0, 0);
        }
      }
    }

    const position = this.position;

    if (this.state != "dead" && this.entranceV.isZero()) {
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
      if (!this.stopped) {
        this._observers.forEach((o) => o.onPlayerStop?.(this));
        this.stopped = true;
      }
    }

    this.collider.transform = this.modelMatrix;

    if (needNotify) {
      this.srv.broadcast(this.makeStatusPacket());
    }

    if (this.ability.type != AbilityType.None) {
      const needAbilityNotyfy = this.ability.decrementTimeLeft(dt);
      if (needAbilityNotyfy) {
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
        this.collideV = CollideVPacket.decode(message.data);
        this.dropAbility();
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
