import { I18nTranslation } from "./I18n";

export const MessageTypes = [
  "alert",
  "warning",
  "notice",
] as const;
export type MessageType = typeof MessageTypes[number];

export type Message = {
  type: MessageType;
  content: string | I18nTranslation;
  options: MessageOptions;
};

export type MessageOptions = {
  timeout: number;
};

export interface NotificationObserver {
  onMessage(message: Message): void;
}

export default class Notification {
  _observers: Array<NotificationObserver> = [];

  addObserver(ob: NotificationObserver) {
    this._observers.push(ob);
  }

  removeObserver(ob: NotificationObserver) {
    this._observers = this._observers.filter((o) => o !== ob);
  }

  alert(content: string | I18nTranslation, options: MessageOptions = { timeout: 5000 }) {
    this._observers.forEach((o) => o.onMessage({ type: "alert", content, options }));
  }

  warning(content: string | I18nTranslation, options: MessageOptions = { timeout: 5000 }) {
    this._observers.forEach((o) => o.onMessage({ type: "warning", content, options }));
  }

  notice(content: string | I18nTranslation, options: MessageOptions = { timeout: 5000 }) {
    this._observers.forEach((o) => o.onMessage({ type: "notice", content, options }));
  }
}
