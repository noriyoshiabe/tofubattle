export type SettingAttribute =
  "nickname" |
  "color" |
  "playerSpeed" |
  "shotSpeed" |
  "autoFire" |
  "autoFireInterval" |
  "autoRecovery" |
  "autoRecoveryInterval";

const defaultValues: Record<SettingAttribute, string> = {
  nickname: "noname",
  color: "0",
  playerSpeed: "50",
  shotSpeed: "50",
  autoFire: "1",
  autoFireInterval: "125",
  autoRecovery: "1",
  autoRecoveryInterval: "200",
};

export interface SettingObserver {
  onSettingChange(setting: Setting, attribute: SettingAttribute): void;
}

export class Setting {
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

  reset() {
    const keys = Object.keys(defaultValues).filter((k) => !["nickname", "color"].includes(k)) as SettingAttribute[];
    keys.forEach((k) => this.setItem(k, defaultValues[k]));
  }

  set nickname(nickname: string) {
    this.setItem("nickname", nickname);
  }

  get nickname() {
    return this.getItem("nickname", defaultValues.nickname);
  }

  set color(color: number) {
    this.setItem("color", String(color));
  }

  get color() {
    const s = this.getItem("color", defaultValues.color);
    return Number(s);
  }

  set playerSpeed(playerSpeed: number) {
    this.setItem("playerSpeed", String(playerSpeed));
  }

  get playerSpeed() {
    const s = this.getItem("playerSpeed", defaultValues.playerSpeed);
    return Number(s);
  }

  set shotSpeed(shotSpeed: number) {
    this.setItem("shotSpeed", String(shotSpeed));
  }

  get shotSpeed() {
    const s = this.getItem("shotSpeed", defaultValues.shotSpeed);
    return Number(s);
  }

  set autoFire(autoFire: boolean) {
    this.setItem("autoFire", autoFire ? "1" : "0");
  }

  get autoFire() {
    const s = this.getItem("autoFire", defaultValues.autoFire);
    return s == "1";
  }

  set autoFireInterval(autoFireInterval: number) {
    this.setItem("autoFireInterval", String(autoFireInterval));
  }

  get autoFireInterval() {
    const s = this.getItem("autoFireInterval", defaultValues.autoFireInterval);
    return Number(s);
  }

  set autoRecovery(autoRecovery: boolean) {
    this.setItem("autoRecovery", autoRecovery ? "1" : "0");
  }

  get autoRecovery() {
    const s = this.getItem("autoRecovery", defaultValues.autoRecovery);
    return s == "1";
  }

  set autoRecoveryInterval(autoRecoveryInterval: number) {
    this.setItem("autoRecoveryInterval", String(autoRecoveryInterval));
  }

  get autoRecoveryInterval() {
    const s = this.getItem("autoRecoveryInterval", defaultValues.autoRecoveryInterval);
    return Number(s);
  }
}
