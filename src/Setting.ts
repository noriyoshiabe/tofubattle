export type SettingAttribute =
  "nickname" |
  "color" | 
  "difficulty" |
  "opponents";

const defaultValues: Record<SettingAttribute, string> = {
  nickname: "noname",
  color: "0",
  difficulty: "normal",
  opponents: "3",
};

export interface SettingObserver {
  onSettingChange(setting: Setting, attribute: SettingAttribute): void;
}

export default class Setting {
  observers: SettingObserver[] = [];
  cache: Record<string, string> = {};

  addObserver(observer: SettingObserver) {
    this.observers.push(observer);
  }

  removeObserver(observer: SettingObserver) {
    this.observers = this.observers.filter((o) => o != observer);
  }

  notifyChange(attribute: SettingAttribute) {
    this.observers.forEach((o) => o.onSettingChange(this, attribute));
  }

  getItem(key: SettingAttribute, defaultValue: string) {
    if (this.cache[key]) {
      return this.cache[key];
    }
    const v = localStorage.getItem("settings." + key) || defaultValue;
    this.cache[key] = v;
    return v;
  }

  setItem(key: SettingAttribute, value: string) {
    localStorage.setItem("settings." + key, value);
    this.cache[key] = value;
    this.notifyChange(key);
  }

  set nickname(nickname: string) {
    this.setItem("nickname", nickname);
  }

  get nickname() {
    return this.getItem("nickname", defaultValues.nickname);
  }

  static limitNickname(nickname: string) {
    return nickname.slice(0, 20);
  }

  set color(color: number) {
    this.setItem("color", String(color));
  }

  get color() {
    const s = this.getItem("color", defaultValues.color);
    return Number(s);
  }

  set difficulty(difficulty: string) {
    this.setItem("difficulty", difficulty);
  }

  get difficulty() {
    return this.getItem("difficulty", defaultValues.difficulty);
  }

  set opponents(opponents: number) {
    this.setItem("opponents", String(opponents));
  }

  get opponents() {
    return Number(this.getItem("opponents", defaultValues.opponents));
  }

  get isNicknameNotSet() {
    return this.getItem("nickname", defaultValues.nickname) == defaultValues.nickname;
  }

  static backgroundColorForColor(c: string) {
    return c == "0" ? "rgb(255, 255, 255)" : "rgb(255, 128, 128)";
  }

  static filterForColor(c: string) {
    return c == "0" ? "none" : `hue-rotate(${c}deg)`;
  }
}
