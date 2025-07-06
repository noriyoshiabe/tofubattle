export interface ViewController {
  readonly el: HTMLElement;
  viewWillAppear?(): Promise<void>;
  viewDidAppear?(): Promise<void>;
  viewWillDisappear?(): Promise<void>;
  viewDidDisappear?(): Promise<void>;
}
