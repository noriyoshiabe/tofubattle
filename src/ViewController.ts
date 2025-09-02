export interface ViewController {
  readonly el: HTMLElement;
  readonly title?: string;
  viewWillAppear?(): Promise<void>;
  viewDidAppear?(): Promise<void>;
  viewWillDisappear?(): Promise<void>;
  viewDidDisappear?(): Promise<void>;
}
