export interface ViewController {
  readonly el: HTMLElement;
  viewWillAppear?(): void;
  viewDidAppear?(): void;
  viewWillDisappear?(): void;
  viewDidDisappear?(): void;
}
