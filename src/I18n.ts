export type Lang = "en" | "ja";

const translations: Record<Lang, Record<string, string>> = {
  "en": {
    "TERMS": "Terms of Service",
  },
  "ja": {
    "TERMS": "利用規約",
  },
}

export default class I18n {
  static lang: Lang = Object.keys(translations).includes(navigator.language) ? navigator.language as Lang : "en";

  static t(key: string) {
    return translations[this.lang][key];
  }
}
