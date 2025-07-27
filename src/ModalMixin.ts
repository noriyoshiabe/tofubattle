const Mixin = {
  _onClickOverlay(e: Event) {
    const _this = (this as unknown as MixinTarget);
    if (e.target == _this.el) {
      _this.el.classList.add("--hidden");
    }
  }
};
type Mixin = typeof Mixin;

type MixinTarget = {
  el: HTMLElement;
};

export default function applyModalMixin(target: MixinTarget) {
  Object.assign(target, Mixin);
  target.el.classList.add("--hidden");
  target.el.addEventListener("touchstart", (target as unknown as Mixin)._onClickOverlay.bind(target), { passive: true} );
  target.el.addEventListener("mousedown", (target as unknown as Mixin)._onClickOverlay.bind(target));
}
