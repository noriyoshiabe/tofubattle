import "./UIView.css";
import pinImgUrl from './assets/pin.svg'
import Engine from './Engine';
import Player from "./Player";

export default class UIView {
  ge: Engine;
  el: HTMLElement;
  name: string;

  constructor(ge: Engine) {
    this.ge = ge;

    this.el = document.createElement("div");
    this.el.id = "ui-view";
    this.name = localStorage.getItem("name") || "noname";

    const pin = document.createElement("img");
    pin.src = pinImgUrl;
    pin.id = "pin";

    const toggleFixAngle = (e: Event) => {
      e.preventDefault();
      this.ge.camera.fixAngle = !this.ge.camera.fixAngle;

      if (this.ge.camera.fixAngle) {
        pin.classList.add("active");
      } else {
        pin.classList.remove("active");
      }
    };

    pin.onmousedown = toggleFixAngle;
    pin.ontouchstart = toggleFixAngle;

    this.el.appendChild(pin);
  }

  set player(player: Player) {
    player.name.text = this.name;

    const name = document.createElement("div");
    name.id = "name";
    name.innerText = this.name;
    name.onclick = () => {
      const n = window.prompt("Nickname", this.name);
      if (n) {
        this.name = n;
        name.innerText = n;
        player.name.text = n;
        localStorage.setItem("name", n);
        player.notifyNameChange();
      }
    }

    this.el.appendChild(name);
  }
}
