export interface ViewController {
  readonly el: HTMLElement;
  render(): void;
  destroy(): void;
}

export type ViewControllerClass = (new (...args: any[]) => ViewController);
