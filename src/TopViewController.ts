import type { ViewController } from './ViewController';
import TopView from "./TopView";

export default class TopViewController implements ViewController {
  view: TopView;

  constructor() {
    this.view = new TopView();
  }

  get el() {
    return this.view.el;
  }
}
