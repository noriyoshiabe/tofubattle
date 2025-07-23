import { AbilityType } from "./Ability";

export default class Session {
  ability: {
    type: AbilityType;
    timeLeft: number;
  } = {
    type: 0,
    timeLeft: 0,
  };
  killCount: number = 0;

  static current: Session | null = null;
  static id: string = "";
  static timer: number | null = null;

  static save() {
    if (this.timer) {
      clearTimeout(this.timer);
    }

    this.timer = setTimeout(() => {
      sessionStorage.setItem("session#" + this.id, JSON.stringify(this.current));
      this.timer = null;
    });
  }

  static load(id: string) {
    this.current = new Session();
    this.id = id;

    const json = sessionStorage.getItem("session#" + this.id);
    if (json) {
      Object.assign(this.current, JSON.parse(json));
    }
  }

  static clear() {
    this.current = null;
    this.id = "";
  }
}
