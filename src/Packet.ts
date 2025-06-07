import { Vector3, Matrix4 } from "./Matrix";
import { concatBuffers } from "./Util";

export const PacketType = {
  InitialConfirmation: 0,
  Status: 1,
  StatusInquiry: 2,
  Profile: 3,
  ProfileInquiry: 4,
  EntryConfirmed: 5,
  Shot: 6,
  Damage: 7,
  CollideV: 8,
} as const;

export type PacketType = typeof PacketType;

export class InitialConfirmationPacket {
  static encode() {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.InitialConfirmation);
    return header;
  }
};

export class StatusPacket {
  static encode(modelMatrix: Matrix4, life: number, stateNumber: number) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.Status);

    const paramater = new ArrayBuffer(3);
    const paramaterView = new DataView(paramater);
    paramaterView.setInt16(0, life);
    paramaterView.setUint8(2, stateNumber);

    return concatBuffers(header, modelMatrix.buffer, paramater);
  }

  static decode(data: ArrayBuffer): [Matrix4, number, number] {
    const matrixBuffer = data.slice(0, 64);
    const paramaterBuffer = data.slice(64);
    const paramaterView = new DataView(paramaterBuffer);
    return [new Matrix4(matrixBuffer), paramaterView.getInt16(0), paramaterView.getUint8(2)];
  }
};

export class StatusInquiryPacket {
  static encode() {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.StatusInquiry);
    return header;
  }
};

export class ProfilePacket {
  static encode(nickname: string, hue: number) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.Profile);
    const hueBuffer = new ArrayBuffer(2);
    const hueView = new DataView(hueBuffer);
    hueView.setUint16(0, hue);
    const nicknameBuffer = new TextEncoder().encode(nickname).buffer;
    return concatBuffers(header, hueBuffer, nicknameBuffer);
  }

  static decode(data: ArrayBuffer): {nickname: string, hue: number} {
    const hueBuffer = data.slice(0, 2);
    const nicknameBuffer = data.slice(2);
    const hueView = new DataView(hueBuffer);
    return {
      nickname: new TextDecoder().decode(nicknameBuffer),
      hue: hueView.getUint16(0),
    };
  }
};

export class ProfileInquiryPacket {
  static encode() {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.ProfileInquiry);
    return header;
  }
};

export class ShotPacket {
  static encode(from: Vector3, to: Vector3, speed: number) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.Shot);
    const speedBuffer = new Uint8Array([speed]);
    return concatBuffers(header, from.buffer, to.buffer, speedBuffer);
  }

  static decode(data: ArrayBuffer) {
    const fromBuffer = data.slice(0, 12);
    const toBuffer = data.slice(12, 24);
    const speedBuffer = data.slice(24);
    return {
      from: new Vector3(fromBuffer),
      to: new Vector3(toBuffer),
      speed: new Uint8Array(speedBuffer)[0],
    };
  }
};

export class DamagePacket {
  static encode(damage: number) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.Damage);
    const damageBuffer = new ArrayBuffer(1);
    const damageView = new DataView(damageBuffer);
    damageView.setUint8(0, damage);
    return concatBuffers(header, damageBuffer);
  }

  static decode(data: ArrayBuffer) {
    const damageView = new DataView(data);
    return damageView.getUint8(0);
  }
};

export class CollideVPacket {
  static encode(v: Vector3) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.CollideV);
    return concatBuffers(header, v.buffer);
  }

  static decode(data: ArrayBuffer) {
    return new Vector3(data);
  }
};
