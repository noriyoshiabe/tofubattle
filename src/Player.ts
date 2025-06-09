import { Vector3, Matrix4 } from "./Matrix";
import Engine from './Engine';
import Tofu, { State2Number, LIFE_MAX } from './Tofu';
import Shot from './Shot';
import { PacketType, StatusPacket, ProfilePacket, CollideVPacket, DamagePacket } from './Packet';
import Stage from './Stage';
import { Setting } from "./Setting";
import type { SettingAttribute, SettingObserver } from "./Setting";
import Peer from "./Peer";

export default class Player extends Tofu implements SettingObserver {
  shot: Shot;
  stage: Stage;
  recoveryTime: number = 0;
  autoRecovery: boolean = true;
  autoRecoveryInterval: number = 200;
  fireSequence: number = 0;
  speed: number = 100;
  lastPosition: Vector3;
  entranceV: Vector3 = new Vector3([0, -15, 0]);
  collideV: Vector3 = new Vector3();

  constructor(ge: Engine, shot: Shot, stage: Stage) {
    super(ge);
    this.shot = shot;
    this.stage = stage;

    this.modelMatrix.translate([0, 15, 0]);
    this.lastPosition = this.modelMatrix.translation();

    this.ge.camera.follow(this);

    this.info.nickname = this.ge.setting.nickname;
    this.hue = this.ge.setting.color;
    this.speed = this.ge.setting.playerSpeed;
    this.autoRecovery = this.ge.setting.autoRecovery;
    this.autoRecoveryInterval = this.ge.setting.autoRecoveryInterval;

    this.ge.setting.addObserver(this);
  }

  onSettingChange(setting: Setting, attribute: SettingAttribute) {
    switch (attribute) {
    case "nickname":
      this.info.nickname = setting.nickname;
      this.ge.broadcast(ProfilePacket.encode(this.info.nickname, this.hue));
      this.ge.srv.send({ type: "enter", user_info: { nickname: setting.nickname } });
      break;
    case "color":
      this.hue = setting.color;
      this.ge.broadcast(ProfilePacket.encode(this.info.nickname, this.hue));
      break;
    case "playerSpeed":
      this.speed = setting.playerSpeed;
      break;
    case "autoRecovery":
      this.autoRecovery = setting.autoRecovery;
      break;
    case "autoRecoveryInterval":
      this.autoRecoveryInterval = setting.autoRecoveryInterval;
      break;
    }
  }

  get focusPoint() {
    let p = this.position;
    p.y = 0.5;
    return p;
  }

  endamage(damage: number) {
    if (!this.ready || this.state == "dead" || this.state == "dying") {
      return;
    }

    this.life -= damage;

    if (0 >= this.life) {
      this.state = "dying";
      this.stateChangedAt = this.ge.now;
    }
    else if (this.state == "alive") {
      this.state = "damage";
      this.stateChangedAt = this.ge.now;
    }

    this.damageDisplay.value = damage;
    this.damage = damage;

    this.ge.broadcast(StatusPacket.encode(this.modelMatrix, this.life, State2Number[this.state]));
    this.ge.broadcast(DamagePacket.encode(damage));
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
        this.state = "alive";
        this.stateChangedAt = this.ge.now;
        needNotify = true;
      }
      break;
    case "dying":
      if (1500 < now - this.stateChangedAt) {
        this.state = "dead";
        this.stateChangedAt = this.ge.now;
        needNotify = true;
      }
      break;
    case "dead":
      if (1500 < now - this.stateChangedAt) {
        this.state = "alive";
        this.stateChangedAt = this.ge.now;
        this.life = LIFE_MAX;
        this.entranceV = new Vector3([0, -15, 0]);
        this.modelMatrix.translate([0, 15, 0]);
        needNotify = true;
      }
      break;
    }

    if (this.ready) {
      if (!this.collideV.isZero()) {
        const position = this.position.add(this.collideV);
        this.stage.clampPosition(position);
        this.modelMatrix = Matrix4.fromTranslation(position);
        this.lastPosition = position;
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
          this.lastPosition = position;
          needNotify = true;
        }

        v = this.ge.controller.moveVectorForPad();
        if (!v.isZero()) {
          const maxDistance = this.speed * 0.5 * (dt / 1000);
          v.scale(maxDistance);
          const position = this.position.add(v);
          this.stage.clampPosition(position);
          this.modelMatrix = Matrix4.fromTranslation(position);
          this.lastPosition = position;
          needNotify = true;
        }

        if (!this.entranceV.isZero()) {
          const v = this.entranceV.clone().scale(dt / 200);
          const position = this.position.add(v);
          this.stage.clampPosition(position);
          this.modelMatrix = Matrix4.fromTranslation(position);
          if (!position.equals(this.lastPosition)) {
            this.lastPosition = position;
            needNotify = true;
          } else {
            this.entranceV.assign(0, 0, 0);
          }
        }
      }
    }

    if (this.state != "dead" && this.entranceV.isZero()) {
      let seq = this.ge.controller.keys["Space"];
      if (seq && seq != this.fireSequence) {
        this.fireSequence = seq;
        let v = this.ge.controller.shotVectorForMouse(this.lastPosition);
        this.shot.fire(this.lastPosition, v.add(this.lastPosition));
      }

      seq = this.ge.controller.padR.seq;
      if (this.ge.controller.padR.inTouch && seq != this.fireSequence) {
        this.fireSequence = seq;
        const v = this.ge.controller.shotVectorForPad();
        this.shot.fire(this.lastPosition, v.add(this.lastPosition));
      }

      this.collider.transform = this.modelMatrix;
    }

    if (needNotify) {
      this.ge.broadcast(StatusPacket.encode(this.modelMatrix, this.life, State2Number[this.state]));
    } else {
      for (const m of this.ge.queryMessages(PacketType.StatusInquiry)) {
        this.ge.unicast(m.peer.id, StatusPacket.encode(this.modelMatrix, this.life, State2Number[this.state]));
      };
    }

    for (const m of this.ge.queryMessages(PacketType.ProfileInquiry)) {
      this.ge.unicast(m.peer.id, ProfilePacket.encode(this.info.nickname, this.hue));
    };

    for (const m of this.ge.queryMessages(PacketType.CollideV)) {
      if (this.collideV.isZero()) {
        this.collideV = CollideVPacket.decode(m.data);
      }
    };

    for (const evt of this.ge.networkEvents) {
      switch (evt.type) {
      case "PeerConnected":
        {
          const id = (evt.data as Peer).id;
          this.ge.unicast(id, StatusPacket.encode(this.modelMatrix, this.life, State2Number[this.state]));
          this.ge.unicast(id, ProfilePacket.encode(this.info.nickname, this.hue));
        }
        break;
      case "PeerConnectionsConfirmed":
        this.ready = true;
        break;
      }
    }
  }

  render(ge: Engine) {
    super.render(ge);
  }
}
