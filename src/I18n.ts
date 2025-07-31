export type Lang = "en" | "ja";

const translations: Record<Lang, Record<string, string>> = {
  "en": {
    "TERMS": "Terms of Service",
    "BACK_TO_TOP_PAGE": "Back to top page",
    "SESSION_TIMEOUT": "Session exited because there was no operation for a certain period of time.",
  },
  "ja": {
    "TERMS": "利用規約",
    "BACK_TO_TOP_PAGE": "トップに戻る",
    "SESSION_TIMEOUT": "一定時間操作がなかったためセッションを終了しました。",
  },
}

export default class I18n {
  static lang: Lang = Object.keys(translations).includes(navigator.language) ? navigator.language as Lang : "en";

  static t(key: string) {
    return translations[this.lang][key];
  }
}
