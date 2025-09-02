import { ulid } from "ulid";
import sha1 from "crypto-js/sha1";
import { AbilityType } from "./Ability";

const sessionExpirationMillis = 24 * 60 * 60 * 1000;
const doNotHack = "[Please don't hack.]";
const doNotCheat = "[Please don't cheat.]";
const dummyMessage = "WW91IGFyZSBhbG1vc3QgZG9uZSE=";
const dummySeparator = "";
const dummySlices = [2, 10];

// Define outside the class to obfuscate with minify
function calcVerifier(json: string) {
  const hash = sha1(json).toString();
  const ret = atob(dummyMessage).split(dummySeparator).slice(...dummySlices).map((_, i) => charAt(hash, Number("0x" + charAt(hash, i)))).join("");
  return ret;
}

// For obfuscation
function charAt(s: string, index: number) {
  return s.charAt(index);
}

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
        const verifier = calcVerifier(json);
        localStorage.setItem("session#" + this.sessionId, verifier + doNotHack + ":" + json);
      }
    });
  }

  static load(sessionId: string) {
    this.current = new Session();
    this.sessionId = sessionId;

    const key = "session#" + this.sessionId
    const item = localStorage.getItem(key);
    if (item) {
      const [verifier, json, session] = this.parseSession(item);

      if (verifier != calcVerifier(json)) {
        localStorage.removeItem(key);
        return;
      }

      const now = new Date().getTime();

      if (sessionExpirationMillis < now - session.updated) {
        localStorage.removeItem(key);
        return;
      }

      Object.assign(this.current, session);
    }

    this.save(); // Touch updated
  }

  static parseSession(item: string) {
    const index = item.indexOf(":");
    const [verifier, json] = [item.slice(0, 8), item.slice(index + 1)];
    return [verifier, json, JSON.parse(json)];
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

  static cleanupOldSessions() {
    const now = new Date().getTime();

    Object.keys(localStorage).filter((k) => k.startsWith("session#")).forEach((key) => {
      setTimeout(() => {
        const item = localStorage.getItem(key);

        if (item) {
          const [_verifier, _json, session] = this.parseSession(item);

          if (sessionExpirationMillis < now - session.updated) {
            localStorage.removeItem(key);
          }
        }
      });
    });
  }
}
