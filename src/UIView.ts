import "./UIView.css";
import Player from "./Player";

export default class UIView {
  el: HTMLElement;
  name: string;

  constructor() {
    this.el = document.createElement("div");
    this.el.id = "ui-view";
    this.name = localStorage.getItem("name") || "noname";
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
