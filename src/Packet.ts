import { mat4, vec3 } from "gl-matrix";
import { concatBuffer } from "./Util";

export const PacketType = {
  Shot: 0,
  Status: 1,
  StatusInquiry: 2,
  Name: 3,
  NameInquiry: 4,
} as const;

export type PacketType = typeof PacketType;

export class ShotPacket {
  static encode(from: vec3, to: vec3) {
    const header = new ArrayBuffer(2);
    const headerView = new DataView(header);
    headerView.setUint16(0, PacketType.Shot);
    return concatBuffer(concatBuffer(header, (from as Float32Array).buffer), (to as Float32Array).buffer);
  }

  static decode(data: ArrayBuffer) {
    const fromBuffer = data.slice(0, 12);
    const toBuffer = data.slice(12);
    return [new Float32Array(fromBuffer), new Float32Array(toBuffer)];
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

export class NamePacket {
  static encode(name: string) {
    const header = new ArrayBuffer(2);
    const headerView = new DataView(header);
    headerView.setUint16(0, PacketType.Name);
    const buffer = new TextEncoder().encode(name).buffer;
    return concatBuffer(header, buffer);
  }

  static decode(data: ArrayBuffer): string {
    return new TextDecoder().decode(data);
  }
};

export class NameInquiryPacket {
  static encode() {
    const header = new ArrayBuffer(2);
    const headerView = new DataView(header);
    headerView.setUint16(0, PacketType.NameInquiry);
    return header;
  }
};
