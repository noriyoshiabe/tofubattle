import "./DebugView.scss";
import html from "./DebugView.html?raw";
import type { ViewController } from "./ViewController";
import Router from "./Router";
import type { Context } from "./Context";
import { elementFromHTML, bindAttributes } from "./Util";

export default class DebugViewController implements ViewController {
  el: HTMLElement;

  constructor(_router: Router, _ctx: Context) {
    this.el = elementFromHTML<HTMLElement>(html);
    bindAttributes(this, this.el);
  }

  onClickErrorReportingTest(_: Event) {
    this.execHoge(null);
  }

  execHoge(hoge: any) {
    hoge();
  }
}
