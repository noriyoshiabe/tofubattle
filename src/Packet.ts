import { mat4, vec3 } from "gl-matrix";
import { concatBuffer } from "./Util";

export const PacketType = {
  Shot: 0,
  Status: 1,
  StatusInquiry: 2,
  Profile: 3,
  ProfileInquiry: 4,
} as const;

export type PacketType = typeof PacketType;

export class ShotPacket {
  static encode(from: vec3, to: vec3, speed: number) {
    const header = new ArrayBuffer(2);
    const headerView = new DataView(header);
    headerView.setUint16(0, PacketType.Shot);
    const speedBuffer = new Uint8Array([speed]);
    return concatBuffer(concatBuffer(concatBuffer(header, (from as Float32Array).buffer), (to as Float32Array).buffer), speedBuffer);
  }

  static decode(data: ArrayBuffer) {
    const fromBuffer = data.slice(0, 12);
    const toBuffer = data.slice(12, 24);
    const speedBuffer = data.slice(24);
    return {
      from: new Float32Array(fromBuffer),
      to: new Float32Array(toBuffer),
      speed: new Uint8Array(speedBuffer)[0],
    };
  }
};

export class StatusPacket {
  static encode(modelMatrix: mat4, life: number, stateNumber: number) {
    const header = new ArrayBuffer(2);
    const headerView = new DataView(header);
    headerView.setUint16(0, PacketType.Status);

    const paramater = new ArrayBuffer(3);
    const paramaterView = new DataView(paramater);
    paramaterView.setInt16(0, life);
    paramaterView.setUint8(2, stateNumber);

    return concatBuffer(concatBuffer(header, (modelMatrix as Float32Array).buffer), paramater);
  }

  static decode(data: ArrayBuffer): [mat4, number, number] {
    const matrixBuffer = data.slice(0, 64);
    const paramaterBuffer = data.slice(64);
    const paramaterView = new DataView(paramaterBuffer);
    return [new Float32Array(matrixBuffer), paramaterView.getInt16(0), paramaterView.getUint8(2)];
  }
};

export class StatusInquiryPacket {
  static encode() {
    const header = new ArrayBuffer(2);
    const headerView = new DataView(header);
    headerView.setUint16(0, PacketType.StatusInquiry);
    return header;
  }
};

export class ProfilePacket {
  static encode(name: string, hue: number) {
    const header = new ArrayBuffer(2);
    const headerView = new DataView(header);
    headerView.setUint16(0, PacketType.Profile);
    const hueBuffer = new ArrayBuffer(2);
    const hueView = new DataView(hueBuffer);
    hueView.setUint16(0, hue);
    const namebuffer = new TextEncoder().encode(name).buffer;
    return concatBuffer(concatBuffer(header, hueBuffer), namebuffer);
  }

  static decode(data: ArrayBuffer): {name: string, hue: number} {
    const hueBuffer = data.slice(0, 2);
    const nameBuffer = data.slice(2);
    const hueView = new DataView(hueBuffer);
    return {
      name: new TextDecoder().decode(nameBuffer),
      hue: hueView.getUint16(0),
    };
  }
};

export class ProfileInquiryPacket {
  static encode() {
    const header = new ArrayBuffer(2);
    const headerView = new DataView(header);
    headerView.setUint16(0, PacketType.ProfileInquiry);
    return header;
  }
};
