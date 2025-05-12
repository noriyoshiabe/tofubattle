import { mat4 } from "gl-matrix";
import { concatBuffer } from "./Util";

export const PacketType = {
  Shot: 0,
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
