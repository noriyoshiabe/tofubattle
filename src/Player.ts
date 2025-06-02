import { Vector3, Matrix4 } from "./Matrix";
import Engine from './Engine';
import type { Model } from './Engine';
import Tofu, { State2Number, LIFE_MAX } from './Tofu';
import Shot from './Shot';
import { PacketType, StatusPacket, ProfilePacket, CollideVPacket } from './Packet';
import type { Subject } from './Camera';
import Scene from './Scene';

export default class Player extends Tofu implements Model, Subject {
  shot: Shot;
  scene: Scene;
  recoveryTime: number = 0;
  autoRecovery: boolean = true;
  autoRecoveryInterval: number = 200;
  fireSequence: number = 0;
  speed: number = 100;
  destination: Vector3 = new Vector3();
  collideV: Vector3 = new Vector3();

  constructor(ge: Engine, shot: Shot, scene: Scene) {
    super(ge);
    this.shot = shot;
    this.scene = scene;
    ge.camera.follow(this);
  }

  damage() {
    if (this.state == "dead" || this.state == "dying") {
      return;
    }

    this.life -= 10;

    if (0 >= this.life) {
      this.state = "dying";
      this.stateChangedAt = this.ge.now;
    }
    else if (this.state == "alive") {
      this.state = "damage";
      this.stateChangedAt = this.ge.now;
    }

    this.ge.broadcast(StatusPacket.encode(this.modelMatrix, this.life, State2Number[this.state]));
  }

  clipXZ(p: Vector3) {
    p.x = Math.max(p.x, this.scene.minX);
    p.x = Math.min(p.x, this.scene.maxX);
    p.z = Math.max(p.z, this.scene.minZ);
    p.z = Math.min(p.z, this.scene.maxZ);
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
        needNotify = true;
      }
      break;
    }

    if (this.collideV.isZero()) {
      let v = this.ge.controller.moveVectorForKeyboard();
      if (!v.isZero()) {
        v.scale(this.speed * 0.5 * (dt / 1000));
        let position = this.modelMatrix.translation();
        position.add(v);
        this.clipXZ(position);
        this.modelMatrix = Matrix4.fromTranslation(position);
        this.lastPosition = position;
        this.destination = position;
        needNotify = true;
      }

     v = this.ge.controller.moveVectorForPad();
     if (!v.isZero()) {
        const maxDistance = this.speed * 0.5 * (dt / 1000);
        v.scale(maxDistance);
        let position = this.modelMatrix.translation();
        position.y = 0.5; // position should be y=0.5 coordinates, but the y in the transformation matrix is zero.
        position.add(v);
        this.clipXZ(position);
        this.modelMatrix = Matrix4.fromTranslation(position);
        this.modelMatrix[13] = 0; // The y in the transformation matrix shoud be zero.
        this.lastPosition = position;
        this.destination = position;
        needNotify = true;
      }
    } else {
      let position = this.modelMatrix.translation();
      position.add(this.collideV);
      this.clipXZ(position);
      this.modelMatrix = Matrix4.fromTranslation(position);
      this.lastPosition = position;
      this.destination = position.clone();
      needNotify = true;

      const sub = this.collideV.clone().scale(dt / 200);
      this.collideV.subtract(sub);
      if (1 > this.collideV.magnitude()) {
        this.collideV = new Vector3();
      }
    }

    if (this.state != "dead") {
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

    if (this.ge.queryMessages(PacketType.StatusInquiry).length) {
      needNotify = true;
    };

    if (needNotify) {
      this.ge.broadcast(StatusPacket.encode(this.modelMatrix, this.life, State2Number[this.state]));
    }

    for (const m of this.ge.queryMessages(PacketType.ProfileInquiry)) {
      this.ge.unicast(m.peer.id, ProfilePacket.encode(this.info.name, this.hue));
    };

    for (const m of this.ge.queryMessages(PacketType.CollideV)) {
      if (this.collideV.isZero()) {
        this.collideV = CollideVPacket.decode(m.data);
      }
    };
  }

  render(ge: Engine) {
    super.render(ge);
  }

  notifyProfileChange() {
    this.ge.broadcast(ProfilePacket.encode(this.info.name, this.hue));
  }
}
