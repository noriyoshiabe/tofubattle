import "./AdView.scss";
import html from "./AdView.html?raw";
import { elementFromHTML } from "./Util";

export default class AdView {
  el: HTMLElement;

  constructor() {
    let _html = html;

    if (import.meta.env.VITE_AD_SENSE_CLIENT_ID && import.meta.env.VITE_AD_SENSE_SLOT_ID) {
      _html = _html.replace("SCRIPT_URL", `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${import.meta.env.VITE_AD_SENSE_CLIENT_ID}`);
      _html = _html.replace("CLIENT_ID", import.meta.env.VITE_AD_SENSE_CLIENT_ID);
      _html = _html.replace("SLOT_ID", import.meta.env.VITE_AD_SENSE_SLOT_ID);
    }

    this.el = elementFromHTML<HTMLElement>(_html);
    this.el.addEventListener("touchend", (e) => e.stopPropagation()); // Avoid click cancel by suppressing display selection magnifier popup on iOS mobile Safari.

    if (import.meta.env.VITE_AD_VIEW_TEST) {
      this.el.classList.add("--test");
      const a = document.createElement("a");
      a.href = "https://www.youtube.com/watch?v=3D0KlnoA2fs";
      a.target = "_blank";
      a.innerText = "Ad view.";
      this.el.appendChild(a);
    }
  }
}
