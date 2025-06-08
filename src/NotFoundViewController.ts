import "./NotFoundView.scss";
import html from './NotFoundView.html?raw';
import type { ViewController } from './ViewController';
import { elementFromHTML, bindAttributes } from './Util';

export default class NotFoundViewController implements ViewController {
  el: HTMLElement;

  constructor() {
    this.el = elementFromHTML(html);
    bindAttributes(this, this.el);
  }

  preventDefault(e: Event) {
    e.preventDefault();
  }

  render() {
  }
}
