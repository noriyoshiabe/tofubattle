export interface ViewController {
  readonly el: HTMLElement;
  render(): void;
}

export type ViewControllerClass = (new (...args: any[]) => ViewController);
