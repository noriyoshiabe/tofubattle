import sha1 from "crypto-js/sha1";
import { AbilityType } from "./Ability";

const sessionExpirationMillis = 24 * 60 * 60 * 1000;
const doNotHack = "[Please don't hack.]"

export default class Session {
  ability: {
    type: AbilityType;
    timeLeft: number;
  } = {
    type: 0,
    timeLeft: 0,
  };
  killCount: number = 0;
  updated: number = 0;

  static current: Session | null = null;
  static id: string = "";
  static timer: number | null = null;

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
        localStorage.setItem("session#" + this.id, verifier + doNotHack + ":" + json);
      }
    });
  }

  static load(id: string) {
    this.current = new Session();
    this.id = id;

    const item = localStorage.getItem("session#" + this.id);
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
  }

  static clear() {
    this.current = null;
    this.id = "";
  }

  static calcVerifier(json: string) {
    const hash = sha1(json).toString();
    const ret = Array(8).fill(0).map((_, i) => hash.charAt(Number("0x" + hash.charAt(i)))).join("");
    return ret;
  }
}
