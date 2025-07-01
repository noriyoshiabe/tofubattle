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

  static current: Session = new Session();
  static roomId: string = "";
  static timer: number | null = null;

  static save() {
    if (this.timer) {
      clearTimeout(this.timer);
    }

    this.timer = setTimeout(() => {
      sessionStorage.setItem("session#" + this.roomId, JSON.stringify(this.current));
      this.timer = null;
    });
  }

  static load(roomId: string) {
    this.current = new Session();
    this.roomId = roomId;

    const json = sessionStorage.getItem("session#" + this.roomId);
    if (json) {
      Object.assign(this.current, JSON.parse(json));
    }
  }
}
