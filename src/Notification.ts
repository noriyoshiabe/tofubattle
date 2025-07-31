export const MessageTypes = [
  "alert",
  "warning",
  "notice",
] as const;
export type MessageType = typeof MessageTypes[number];

export type Message = {
  type: MessageType;
  text: string;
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

  alert(text: string) {
    this._observers.forEach((o) => o.onMessage({ type: "alert", text }));
  }

  warning(text: string) {
    this._observers.forEach((o) => o.onMessage({ type: "warning", text }));
  }

  notice(text: string) {
    this._observers.forEach((o) => o.onMessage({ type: "notice", text }));
  }
}
