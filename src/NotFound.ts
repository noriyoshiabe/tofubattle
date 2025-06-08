import notFoundHtml from './NotFound.html?raw';
import type { ViewController } from './ViewController';
import { elementFromHTML } from './Util';

export default class NotFound implements ViewController {
  el: HTMLElement;

  constructor() {
    this.el = elementFromHTML(notFoundHtml);
  }

  render() {}
}
