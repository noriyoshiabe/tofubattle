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
  healTime: number = 0;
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

  raycastToFieldPlane(point: Vector3) {
    //   Reffered to https://qiita.com/edo_m18/items/c8808f318f5abfa8af1e
    // x0 and m for arranged for orthographic.

    const n = new Vector3(0, 1, 0);
    const x = new Vector3(0, 0.5, 0);
    const h = n.dot(x);
    const x0 = point.clone().add(this.ge.camera.eye);
    const m = this.ge.camera.eyeVector.clone().normalize();

    return x0.add(m.scale((h - n.dot(x0)) / n.dot(m)));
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
      this.healTime += dt;
      if (200 < this.healTime) {
        const prevLife = this.life;
        this.life++;
        this.life = Math.min(this.life, LIFE_MAX);
        this.healTime = this.healTime % 200;
        if (prevLife != this.life) {
          needNotify = true;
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
      let v = this.ge.controller.moveVectorForKeyboard;
      if (!v.isZero()) {
        v.scale(dt / 100);
        let position = this.modelMatrix.translation();
        position.add(v);
        this.clipXZ(position);
        this.modelMatrix = Matrix4.fromTranslation(position);
        this.lastPosition = position;
        this.destination = position;
        needNotify = true;
      }

      if (this.ge.controller.moveMode == "screen") {
        const applyMove = (position: Vector3) => {
          const maxDistance = this.speed * (dt / 1000);

          if (maxDistance < position.distance(this.lastPosition)) {
            let v = position.clone().subtract(this.lastPosition);
            position.copy(this.lastPosition).add(v.normalize().scale(maxDistance));
          }

          this.clipXZ(position);
          this.modelMatrix = Matrix4.fromTranslation(position);
          this.modelMatrix[13] = 0; // Raycast intersects with y=0.5 coordinates, but the y in the transformation matrix shoud be zero
          this.lastPosition = position;
        };

        if (this.ge.controller.touchCount) {
          const point = this.ge.camera.unproject(this.ge.controller.touchMovePoint);
          let position = this.raycastToFieldPlane(point);
          position.subtract(this.ge.camera.offset); // Avoid hidden by finger.

          this.destination.copy(position);

          applyMove(position);
          needNotify = true;
        } else {
          if (!this.destination.equals(this.lastPosition)) {
            let position = this.destination.clone();

            applyMove(position);
            needNotify = true;
          }
        }
      } else {
        if (!this.ge.controller.padL.point.isZero()) {
          const padCenter = this.ge.camera.unproject(this.ge.controller.padL.center);
          const vFrom = this.raycastToFieldPlane(padCenter);
          const padPoint = this.ge.camera.unproject(this.ge.controller.padL.point);
          let v = this.raycastToFieldPlane(padPoint).subtract(vFrom);
          const maxDistance = this.speed * 0.3 * (dt / 1000);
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
      let willShot = false;

      let seq = this.ge.controller.keys["Space"];
      if (seq && seq != this.fireSequence) {
        this.fireSequence = seq;
        willShot = true;
      }

      if (this.ge.controller.shotMode == "screen") {
        seq = this.ge.controller.touches[0];
        if (seq && this.ge.controller.hasShotTouch && seq != this.fireSequence) {
          this.fireSequence = seq;
          willShot = true;
        }
      } else {
        seq = this.ge.controller.padR.seq;
        if (!this.ge.controller.padR.point.isZero() && seq != this.fireSequence) {
          this.fireSequence = seq;
          willShot = true;
        }
      }

      if (willShot) {
        if (this.ge.controller.shotMode == "screen") {
          for (const tsp of this.ge.controller.touchShotPoints) {
            const point = this.ge.camera.unproject(tsp);
            const target = this.raycastToFieldPlane(point);
            this.shot.fire(this.lastPosition, target);
          }
        } else {
          const target = this.lastPosition.clone();
          const padCenter = this.ge.camera.unproject(this.ge.controller.padR.center);
          const vFrom = this.raycastToFieldPlane(padCenter);
          const padPoint = this.ge.camera.unproject(this.ge.controller.padR.point);
          const v = this.raycastToFieldPlane(padPoint).subtract(vFrom);
          this.shot.fire(this.lastPosition, target.add(v));
        }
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
