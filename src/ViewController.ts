export interface ViewController {
  el: HTMLElement;
  viewWillAppear(): void;
  destroy(): void;
}
