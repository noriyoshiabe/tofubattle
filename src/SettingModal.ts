import "./SettingModal.css";
import Engine from './Engine';
import Player from "./Player";

export default class SettingModal {
  ge: Engine;
  el: HTMLElement;
  name: HTMLInputElement;
  color: HTMLInputElement;
  _player: Player | null = null;
  _shown: boolean = false;

  constructor(ge: Engine) {
    this.ge = ge;

    this.el = document.createElement("div");
    this.el.id = "setting";
    this.el.addEventListener("touchmove", (e: TouchEvent) => e.preventDefault());
    this.el.classList.add("hidden");

    const nameLabel = document.createElement("label");
    nameLabel.htmlFor = "name";
    nameLabel.innerText = "Nickname:";
    this.el.appendChild(nameLabel);

    this.name = document.createElement("input");
    this.name.id = "name";
    this.name.type = "text";
    this.name.value = localStorage.getItem("name") || "noname";
    this.name.addEventListener("change", (_) => {
      const n = this.name.value || "noname";
      this._player!.name.text = n;
      this._player!.notifyProfileChange();
      localStorage.setItem("name", n);
      this.name.blur();
    });
    this.name.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        const n = this.name.value || "noname";
        this._player!.name.text = n;
        this._player!.notifyProfileChange();
        localStorage.setItem("name", n);
        this.name.blur();
      }
    });

    this.el.appendChild(this.name);

    const colorLabel = document.createElement("label");
    colorLabel.htmlFor = "color";
    colorLabel.innerText = "Color:";
    this.el.appendChild(colorLabel);

    const colorValue = localStorage.getItem("color") || "0";
    this.color = document.createElement("input");
    this.color.id = "color";
    this.color.type = "range";
    this.color.min = "0";
    this.color.max = "360";
    this.color.style.backgroundColor = this.backgroundColorForColor(colorValue);
    this.color.style.filter = this.filterForColor(colorValue);
    this.color.value = colorValue;
    this.color.addEventListener("touchmove", (e: TouchEvent) => {
      e.stopPropagation();
    });
    this.color.addEventListener("input", (_) => {
      this._player!.hue = Number(this.color.value);
      this._player!.notifyProfileChange();
      this.color.style.backgroundColor = this.backgroundColorForColor(this.color.value);
      this.color.style.filter = this.filterForColor(this.color.value);
      localStorage.setItem("color", this.color.value);
    });

    this.el.appendChild(this.color);
  }

  set shown(shown: boolean) {
    this._shown = shown;

    if (shown) {
      this.el.classList.remove("hidden");
      this.ge.controller.ignoreKeyEvent = true;
    } else {
      this.el.classList.add("hidden");
      this.ge.controller.ignoreKeyEvent = false;
    }
  }

  get shown() {
    return this._shown;
  }

  set player(player: Player) {
    this._player = player;
    player.name.text = this.name.value || "noname";
    player.hue = Number(this.color.value || "0");
  }

  backgroundColorForColor(c: string) {
    return c == "0" ? "rgb(255, 255, 255)" : "rgb(255, 128, 128)";
  }

  filterForColor(c: string) {
    return c == "0" ? "none" : `hue-rotate(${c}deg)`;
  }
}
