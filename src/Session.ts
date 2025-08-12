import { ulid } from "ulid";
import sha1 from "crypto-js/sha1";
import { AbilityType } from "./Ability";

const sessionExpirationMillis = 24 * 60 * 60 * 1000;
const doNotHack = "[Please don't hack.]"
const doNotCheat = "[Please don't cheat.]"

export default class Session {
  ability: {
    type: AbilityType;
    timeLeft: number;
  } = {
    type: 0,
    timeLeft: 0,
  };
  killCount: number = 0;
  killCountUpdatedAt: number = 0;

  updated: number = 0;

  static _clientId: string | null = null;
  static _deviceId: string | null = null;
  static _deviceIdHash: string | null = null;

  static current: Session | null = null;
  static sessionId: string = "";
  static timer: number | null = null;

  static get clientId() {
    if (!this._clientId) {
      this._clientId = sessionStorage.getItem("clientId");
      if (!this._clientId) {
        this._clientId = ulid();
        sessionStorage.setItem("clientId", this._clientId);
      }
    }
    return this._clientId;
  }

  static get deviceId() {
    if (!this._deviceId) {
      this._deviceId = localStorage.getItem("deviceId");
      if (!this._deviceId) {
        this._deviceId = ulid();
        localStorage.setItem("deviceId", this._deviceId);
      }
    }
    return this._deviceId;
  }

  static get deviceIdHash() {
    if (!this._deviceIdHash) {
      this._deviceIdHash = sha1(this.deviceId + doNotCheat).toString();
    }
    return this._deviceIdHash;
  }

  static save() {
    if (this.timer) {
      clearTimeout(this.timer);
    }

    this.timer = setTimeout(() => {
      this.timer = null;

      if (this.current) {
        this.current.updated = new Date().getTime();
        const json = JSON.stringify(this.current)
        const verifier = this.calcVerifier(json);
        localStorage.setItem("session#" + this.sessionId, verifier + doNotHack + ":" + json);
      }
    });
  }

  static load(sessionId: string) {
    this.current = new Session();
    this.sessionId = sessionId;

    const item = localStorage.getItem("session#" + this.sessionId);
    if (item) {
      const index = item.indexOf(":");
      const [verifier, json] = [item.slice(0, 8), item.slice(index + 1)];

      if (verifier != this.calcVerifier(json)) {
        return;
      }

      const now = new Date().getTime();
      const session = JSON.parse(json);

      if (sessionExpirationMillis < now - session.updated) {
        return;
      }

      Object.assign(this.current, session);
    }

    this.save(); // Touch updated
  }

  static reload() {
    if (this.current) {
      this.load(this.sessionId);
    }
  }

  static clear() {
    this.current = null;
    this.sessionId = "";
  }

  static calcVerifier(json: string) {
    const hash = sha1(json).toString();
    const ret = Array(8).fill(0).map((_, i) => hash.charAt(Number("0x" + hash.charAt(i)))).join("");
    return ret;
  }
}
