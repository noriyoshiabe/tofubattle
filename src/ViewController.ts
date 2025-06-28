import Router from "./Router";

export interface ViewController {
  readonly el: HTMLElement;
  viewWillAppear?(router?: Router): Promise<void>;
  viewDidAppear?(router?: Router): Promise<void>;
  viewWillDisappear?(router?: Router): Promise<void>;
  viewDidDisappear?(router?: Router): Promise<void>;
}
