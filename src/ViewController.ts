export interface ViewController {
  readonly el: HTMLElement;
  render(): void;
}
