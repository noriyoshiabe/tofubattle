export type Lang = "en" | "ja";

const translations: Record<Lang, Record<string, string>> = {
  "en": {
    "TERMS": "Terms of Service",
    "BACK_TO_TOP_PAGE": "Back to top page",
    "SESSION_TIMEOUT": "Session exited because there was no operation for a certain period of time.",
    "ClOULD_NOT_ESTABLISH_WEBRTC_CONNECTION": `WebRTC connection could not be established due to your or opponent's network environment.`,
    "ClOULD_NOT_ESTABLISH_CONNECTION_TO_OPPONENT": "Could not establish connection with opponent.",
    "URL_COPIED": "Copied the URL of this room. Share it with your friends to join the game immediately. Please note that there are only 4 players per room.",
    "MAINTENANCE_NOTICE": "The service is currently under maintenance. Please wait a moment until it resumes.",
    "SYSTEM_FAILURE_NOTICE": "There is currently a system failure. Please wait a while until it recovers.",
    "HTML_TITLE_PRIVACY_POLICY": "Privacy Policy",
    "HTML_TITLE_TERMS": "Terms of Service",
    "HTML_TITLE_SUPPORT": "Support",
    "HTML_TITLE_RELEASE_NOTES": "Release Notes",
  },
  "ja": {
    "TERMS": "利用規約",
    "BACK_TO_TOP_PAGE": "トップに戻る",
    "SESSION_TIMEOUT": "一定時間操作がなかったためセッションを終了しました。",
    "ClOULD_NOT_ESTABLISH_WEBRTC_CONNECTION": `あなたか対戦相手のネットワーク環境によりWebRTCの接続が確立できませんでした。`,
    "ClOULD_NOT_ESTABLISH_CONNECTION_TO_OPPONENT": "対戦相手との接続を確立できませんでした。",
    "URL_COPIED": "このルームのURLをコピーしました。友達にシェアするとすぐにゲームに参加できます。1ルーム4人までなのでご注意ください。",
    "MAINTENANCE_NOTICE": "メンテナンス中です。<br />再開まで今しばらくお待ちください。",
    "SYSTEM_FAILURE_NOTICE": "システムで障害が発生しています。<br />復旧まで今しばらくお待ちください。",
    "HTML_TITLE_PRIVACY_POLICY": "プライバシーポリシー",
    "HTML_TITLE_TERMS": "利用規約",
    "HTML_TITLE_SUPPORT": "サポート",
    "HTML_TITLE_RELEASE_NOTES": "リリースノート",
  },
}

export interface I18nObserver {
  onChangeLang(lang: Lang): void;
}

export class I18nTranslation {
  key: string;

  constructor(key: string) {
    this.key = key;
  }

  toString() {
    return translations[I18n._lang][this.key];
  }
};

export default class I18n {
  static _observers: Array<I18nObserver> = [];
  static _lang: Lang = localStorage.getItem("lang") as Lang || (Object.keys(translations).includes(navigator.language) ? navigator.language as Lang : "en");

  static get lang() {
    return this._lang;
  }

  static set lang(lang: Lang) {
    this._lang = lang;
    localStorage.setItem("lang", lang);
    this._observers.forEach((o) => o.onChangeLang(lang));
  }

  static t(key: string): string {
    return new I18nTranslation(key) as unknown as string;
  }

  static addObserver(ob: I18nObserver) {
    this._observers.push(ob);
  }

  static removeObserver(ob: I18nObserver) {
    this._observers = this._observers.filter((o) => o !== ob);
  }
}
