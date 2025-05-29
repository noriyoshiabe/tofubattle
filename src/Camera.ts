import { Matrix4, Vector3, Vector2 } from "./Matrix";
import Engine from './Engine';

export interface Subject {
  position: Vector3;
}

export default class Camera {
  ge: Engine;
  projectionMatrix: Matrix4;
  viewMatrix: Matrix4;
  rotation: number;
  targetRotation: number;
  initialEye: Vector3;
  eyeVector: Vector3;
  eye: Vector3;
  center: Vector3;
  subject?: Subject;
  offset: Vector3;
  speed: number;
  currentSpeed: number;
  fixAngle: boolean = false;

  constructor(ge: Engine) {
    this.ge = ge;
    this.projectionMatrix = new Matrix4();
    this.viewMatrix = new Matrix4();
    this.rotation = 0;
    this.targetRotation = 0;
    this.initialEye = new Vector3(-20, 21, -20);
    this.center = new Vector3(0, 0, 0);
    this.offset = new Vector3(-1, 0, -1);

    this.initialEye.add(this.offset);
    this.center.add(this.offset);

    this.eyeVector = this.initialEye.clone().rotateY([0, 0, 0], this.rotation);
    this.eye = this.eyeVector.clone();
    this.speed = 100;
    this.currentSpeed = this.speed;
  }

  update({gl, dt}: Engine) {
    this.rotation = this.rotation + (this.targetRotation - this.rotation) * (dt / 1000) * 8;
    this.eyeVector.copy(this.initialEye).rotateY([0, 0, 0], this.rotation);

    const aspect = gl.canvas.width / gl.canvas.height;

    if (this.subject) {
      if (!this.fixAngle) {
        const point = this.projectUnit(this.subject.position); // Without offset.
                                                               // Since what needs to know is that finger is close to the edge of the screen.
        const div = Math.max(Math.abs(point.x), Math.abs(point.y));
        const scaledToNearestScreenEdge = point.clone().scale(div == 0 ? 1 : 1 / div);
        const scaledMagnitude = scaledToNearestScreenEdge.magnitude();

        if (0 == scaledMagnitude) {
          this.currentSpeed = this.currentSpeed * (1 - dt / 200);
        } else {
          const pointMagnitude = point.magnitude();
          let scale = pointMagnitude / scaledMagnitude;
          scale = Math.min(scale, 0.85); // Buffer for edge of screen.
          scale *= 0.035;

          const angle = (1 < aspect ? new Vector2(0, 1) : new Vector2(1, 0)).angle(point);
          const narrowScreenWidthAdjustment = 1 < aspect ? Math.abs(angle * (180 / Math.PI) - 90) / 90 * 0.35 + 1
                                                         : (Math.abs(angle * (180 / Math.PI) - 90) / 90 * 1.1 + 0.8);
          const veticalAdjustment = (0 < point.y ? 1.2 : 1);
          const cornerAdjustment = 1 < pointMagnitude ? 1 / pointMagnitude : 1;
         
          this.currentSpeed = this.speed * scale * narrowScreenWidthAdjustment * veticalAdjustment * cornerAdjustment;
        }
      } else {
        this.currentSpeed = this.currentSpeed * (1 - dt / 200);
      }

      const subjectPosition = this.subject.position.clone().add(this.offset);
      this.center.lerp(subjectPosition, this.currentSpeed * (dt / 1000));
    }

    this.eye.copy(this.eyeVector).add(this.center);

    let scale = 6;
    if (gl.canvas.width < gl.canvas.height) {
      scale /= aspect;
    }
    this.projectionMatrix.ortho(-scale * aspect, scale * aspect, -scale, scale, 0, 100);
    this.viewMatrix.lookAt(this.eye, this.center, [0, 1, 0]);
  }

  projectUnit(worldPoint: Vector3) {
    let point = worldPoint.clone();
    point.transformMat4(this.viewMatrix);
    point.transformMat4(this.projectionMatrix);
    return new Vector2(point.x, point.y);
  }

  project(worldPoint: Vector3) {
    let point = this.projectUnit(worldPoint);
    return new Vector2((point.x + 1) / 2 * this.ge.gl.canvas.width, (-point.y + 1) / 2 * this.ge.gl.canvas.height);
  }

  unproject(screenPoint: Vector2) {
    let inverseProjection = this.projectionMatrix.clone().invert();
    let inverseView = this.viewMatrix.clone().invert();

    let point = new Vector3(screenPoint.x / this.ge.gl.canvas.width * 2 - 1, screenPoint.y * -1 / this.ge.gl.canvas.height * 2 + 1, 0);
    point.transformMat4(inverseProjection);
    point.transformMat4(inverseView);
    return point.subtract(this.center);
  }

  follow(subject: Subject) {
    this.subject = subject;
  }
}
