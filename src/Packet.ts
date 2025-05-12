import { mat4 } from "gl-matrix";
import { concatBuffer } from "./Util";

export const PacketType = {
  Shot: 0,
  Status: 1,
} as const;

export type PacketType = typeof PacketType;

export class ShotPacket {
  static encode(origin: mat4) {
    const header = new ArrayBuffer(2);
    const headerView = new DataView(header);
    headerView.setUint16(0, PacketType.Shot);
    return concatBuffer(header, (origin as Float32Array).buffer);
  }

  static decode(data: ArrayBuffer): mat4 {
    return new Float32Array(data);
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
