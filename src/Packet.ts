import { Vector3, Matrix4 } from "./Matrix";
import { concatBuffers } from "./Util";
import { BulletType } from "./Shot";
import { AbilityType } from "./Ability";
import { TofuState } from "./Tofu";
import { ItemState } from "./Item";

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
  Item: 9,
  ItemObtain: 10,
  Ability: 11,
  AbilityInquiry: 12,
  Killed: 13,
  KillCount: 14,
} as const;
export type PacketType = typeof PacketType[keyof typeof PacketType];

export class InitialConfirmationPacket {
  static encode() {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.InitialConfirmation);
    return header;
  }
};

export class StatusPacket {
  static encode(modelMatrix: Matrix4, life: number, state: TofuState) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.Status);

    const paramater = new ArrayBuffer(3);
    const paramaterView = new DataView(paramater);
    paramaterView.setInt16(0, life);
    paramaterView.setUint8(2, state);

    return concatBuffers(header, modelMatrix.buffer, paramater);
  }

  static decode(data: ArrayBuffer) {
    const matrixBuffer = data.slice(0, 64);
    const paramaterBuffer = data.slice(64);
    const paramaterView = new DataView(paramaterBuffer);
    return {
      modelMatrix: new Matrix4(matrixBuffer),
      life: paramaterView.getInt16(0),
      state: paramaterView.getUint8(2) as TofuState,
    };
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
  static encode(from: Vector3, to: Vector3, speed: number, bulletType: BulletType) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.Shot);
    const paramaterBuffer = new Uint8Array([speed, bulletType]);
    return concatBuffers(header, from.buffer, to.buffer, paramaterBuffer);
  }

  static decode(data: ArrayBuffer) {
    const fromBuffer = data.slice(0, 12);
    const toBuffer = data.slice(12, 24);
    const paramaterBuffer = data.slice(24);
    const paramaterView = new DataView(paramaterBuffer);
    return {
      from: new Vector3(fromBuffer),
      to: new Vector3(toBuffer),
      speed: paramaterView.getUint8(0),
      bulletType: paramaterView.getUint8(1) as BulletType,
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

export class ItemPacket {
  static encode(
    id: string,
    position: Vector3,
    gravityV: number,
    horizontalV: Vector3,
    state: ItemState,
    abilityType: AbilityType,
    abilityTimeLeft: number,
    question: boolean
  ) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.Item);
    const idBuffer = new TextEncoder().encode(id).buffer;
    const paramater = new ArrayBuffer(9);
    const paramaterView = new DataView(paramater);
    paramaterView.setFloat32(0, gravityV);
    paramaterView.setUint8(4, state);
    paramaterView.setUint8(5, abilityType);
    paramaterView.setInt16(6, abilityTimeLeft);
    paramaterView.setUint8(8, Number(question));
    return concatBuffers(header, idBuffer, position.buffer, horizontalV.buffer, paramater);
  }

  static decode(data: ArrayBuffer) {
    const idBuffer = data.slice(0, 8);
    const positionBuffer = data.slice(8, 20);
    const horizontalVBuffer = data.slice(20, 32);
    const paramaterBuffer = data.slice(32);
    const paramaterView = new DataView(paramaterBuffer);
    return {
      id: new TextDecoder().decode(idBuffer),
      position: new Vector3(positionBuffer),
      gravityV: paramaterView.getFloat32(0),
      horizontalV: new Vector3(horizontalVBuffer),
      state: paramaterView.getUint8(4) as ItemState,
      abilityType: paramaterView.getUint8(5) as AbilityType,
      abilityTimeLeft: paramaterView.getInt16(6),
      question: Boolean(paramaterView.getUint8(8)),
    };
  }
};

export class ItemObtainPacket {
  static encode(id: string) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.ItemObtain);
    const idBuffer = new TextEncoder().encode(id).buffer;
    return concatBuffers(header, idBuffer);
  }

  static decode(data: ArrayBuffer) {
    const idBuffer = data.slice(0, 8);
    return new TextDecoder().decode(idBuffer);
  }
}

export class AbilityPacket {
  static encode(type: AbilityType, timeLeft: number, obtained: boolean) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.Ability);

    const paramater = new ArrayBuffer(4);
    const paramaterView = new DataView(paramater);
    paramaterView.setUint8(0, type);
    paramaterView.setInt16(1, timeLeft);
    paramaterView.setUint8(3, Number(obtained));

    return concatBuffers(header, paramater);
  }

  static decode(data: ArrayBuffer): {
    type: AbilityType;
    timeLeft: number;
    obtained: boolean;
  } {
    const paramaterView = new DataView(data);
    return {
      type: paramaterView.getUint8(0) as AbilityType,
      timeLeft: paramaterView.getInt16(1),
      obtained: Boolean(paramaterView.getUint8(3)),
    };
  }
};

export class AbilityInquiryPacket {
  static encode() {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.AbilityInquiry);
    return header;
  }
};

export class KilledPacket {
  static encode(hash: string) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.Killed);
    const hashBuffer = new TextEncoder().encode(hash).buffer;
    return concatBuffers(header, hashBuffer);
  }

  static decode(data: ArrayBuffer) {
    return new TextDecoder().decode(data);
  }
};

export class KillCountPacket {
  static encode(count: number, silent: boolean) {
    const header = new ArrayBuffer(1);
    const headerView = new DataView(header);
    headerView.setUint8(0, PacketType.KillCount);
    const paramater = new ArrayBuffer(3);
    const paramaterView = new DataView(paramater);
    paramaterView.setUint16(0, count);
    paramaterView.setUint8(2, Number(silent));
    return concatBuffers(header, paramater);
  }

  static decode(data: ArrayBuffer) {
    const paramaterView = new DataView(data);
    return {
      count: paramaterView.getUint16(0),
      silent: Boolean(paramaterView.getUint8(2)),
    };
  }
};
