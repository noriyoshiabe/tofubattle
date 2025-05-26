import { mat4, vec3 } from "gl-matrix";
import Engine from './Engine';
import type { Model } from './Engine';
import Tofu, { State2Number, LIFE_MAX } from './Tofu';
import Shot from './Shot';
import { PacketType, StatusPacket, ProfilePacket } from './Packet';
import type { Subject } from './Camera';
import Scene from './Scene';

export default class Player extends Tofu implements Model, Subject {
  shot: Shot;
  scene: Scene;
  healTime: number = 0;
  fireSequence: number = 0;
  speed: number = 100;
  destination: vec3 = vec3.create();
  collideV: vec3 = vec3.create();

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

  raycastToFieldPlane(point: vec3) {
    //   Reffered to https://qiita.com/edo_m18/items/c8808f318f5abfa8af1e
    // x0 and m for arranged for orthographic.

    const n = vec3.fromValues(0, 1, 0);
    const x = vec3.fromValues(0, 0.5, 0);
    const h = vec3.dot(n, x);
    const x0 = vec3.add(vec3.create(), point, this.ge.camera.eye);
    const m = vec3.normalize(vec3.create(), this.ge.camera.eyeVector);

    return vec3.add(vec3.create(), x0, vec3.scale(vec3.create(), m, (h - vec3.dot(n, x0)) / vec3.dot(n, m)));
  }

  clipXZ(p: vec3) {
    p[0] = Math.max(p[0], this.scene.minX);
    p[0] = Math.min(p[0], this.scene.maxX);
    p[2] = Math.max(p[2], this.scene.minZ);
    p[2] = Math.min(p[2], this.scene.maxZ);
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
        this.healTime = this.healTime % 100;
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

    let v = this.ge.controller.moveVectorForKeyboard;
    if (!vec3.equals(v, vec3.create())) {
      vec3.scale(v, v, dt / 100);
      const m = this.modelMatrix;
      let position = vec3.fromValues(m[12], m[13], m[14]);
      vec3.add(position, position, v);
      this.clipXZ(position);
      this.modelMatrix = mat4.fromTranslation(mat4.create(), position);
      this.lastPosition = position;
      this.destination = position;
      needNotify = true;
    }

    if (!vec3.equals(this.collideV, vec3.create())) {
      const m = this.modelMatrix;
      let position = vec3.fromValues(m[12], m[13], m[14]);
      vec3.add(position, position, this.collideV);
      this.clipXZ(position);
      this.modelMatrix = mat4.fromTranslation(mat4.create(), position);
      this.lastPosition = position;
      this.destination = position;
      needNotify = true;

      const sub = vec3.scale(vec3.create(), this.collideV, dt / 200);
      const nextV = vec3.subtract(this.collideV, this.collideV, sub);
      if (1 > vec3.length(nextV)) {
        this.collideV = vec3.create();
      } else {
        this.collideV = nextV;
      }
    }

    const applyMove = (position: vec3) => {
      const maxDistance = this.speed * (dt / 1000);

      if (maxDistance < vec3.distance(position, this.lastPosition)) {
        let v = vec3.sub(vec3.create(), position, this.lastPosition);
        vec3.normalize(v, v);
        vec3.add(position, this.lastPosition, vec3.scale(vec3.create(), v, maxDistance));
      }

      this.clipXZ(position);
      this.modelMatrix = mat4.fromTranslation(mat4.create(), position);
      this.modelMatrix[13] = 0; // Raycast intersects with y=0.5 coordinates, but the y in the transformation matrix shoud be zero
      this.lastPosition = position;
    };

    if (this.ge.controller.touchCount) {
      const point = this.ge.camera.unproject(this.ge.controller.touchMovePoint);
      let position = this.raycastToFieldPlane(point);
      vec3.subtract(position, position, this.ge.camera.offset); // Avoid hidden by finger.

      this.destination = vec3.copy(vec3.create(), position);

      applyMove(position);
      needNotify = true;
    } else {
      if (!vec3.equals(this.destination, this.lastPosition)) {
        let position = vec3.copy(vec3.create(), this.destination);

        applyMove(position);
        needNotify = true;
      }
    }

    if (this.state != "dead") {
      let willShot = false;

      let seq = this.ge.controller.keys["Space"];
      if (seq && seq != this.fireSequence) {
        this.fireSequence = seq;
        willShot = true;
      }

      seq = this.ge.controller.touches[0];
      if (seq && this.ge.controller.touchCount > 1 && seq != this.fireSequence) {
        this.fireSequence = seq;
        willShot = true;
      }

      if (willShot) {
        for (const tsp of this.ge.controller.touchShotPoints) {
          const point = this.ge.camera.unproject(tsp);
          const target = this.raycastToFieldPlane(point);
          this.shot.fire(this.lastPosition, target);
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
  }

  render(ge: Engine) {
    super.render(ge);
  }

  notifyProfileChange() {
    this.ge.broadcast(ProfilePacket.encode(this.info.name, this.hue));
  }
}
