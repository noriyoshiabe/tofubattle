import "./UIView.css";
import pinImgUrl from './assets/pin.svg'
import rotateImgUrl from './assets/rotate.svg'
import Engine from './Engine';
import Player from "./Player";

export default class UIView {
  ge: Engine;
  el: HTMLElement;
  name: string;

  pin: HTMLElement;
  rotateL: HTMLElement;
  rotateR: HTMLElement;

  constructor(ge: Engine) {
    this.ge = ge;

    this.el = document.createElement("div");
    this.el.id = "ui-view";
    this.name = localStorage.getItem("name") || "noname";

    const toggleFixAngle = (e: Event) => {
      e.preventDefault();
      this.ge.camera.fixAngle = !this.ge.camera.fixAngle;

      if (this.ge.camera.fixAngle) {
        pin.classList.add("active");
      } else {
        pin.classList.remove("active");
      }
    };

    const pin = this.createButton(pinImgUrl);
    pin.id = "pin";
    pin.onmousedown = toggleFixAngle;
    pin.ontouchstart = toggleFixAngle;
    this.el.appendChild(pin);
    this.pin = pin;

    const rotate = (e: Event) => {
      e.preventDefault();
      const el = e.target as HTMLElement;
      switch (el.id) {
      case "rotateL":
        this.ge.camera.targetRotation += 30;
        break;
      case "rotateR":
        this.ge.camera.targetRotation -= 30;
        break;
      }
      el.classList.add("active");
    };

    const rotateEnd = (e: Event) => {
      e.preventDefault();
      (e.target as HTMLElement).classList.remove("active");
    };

    const rotateL = this.createButton(rotateImgUrl);
    rotateL.id = "rotateL";
    rotateL.onmousedown = rotate;
    rotateL.ontouchstart = rotate;
    rotateL.onmouseup = rotateEnd;
    rotateL.ontouchend = rotateEnd;

    this.el.appendChild(rotateL);
    this.rotateL = rotateL;

    const rotateR = this.createButton(rotateImgUrl);
    rotateR.id = "rotateR";
    rotateR.onmousedown = rotate;
    rotateR.ontouchstart = rotate;
    rotateR.onmouseup = rotateEnd;
    rotateR.ontouchend = rotateEnd;

    this.el.appendChild(rotateR);
    this.rotateR = rotateR;

    this.showCameraControl = false;
  }

  set showCameraControl(show: boolean) {
    if (show) {
      this.pin.classList.remove("hidden");
      this.rotateL.classList.remove("hidden");
      this.rotateR.classList.remove("hidden");
    } else {
      this.pin.classList.add("hidden");
      this.rotateL.classList.add("hidden");
      this.rotateR.classList.add("hidden");
    }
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

  createButton(imgUrl: string) {
    const container = document.createElement("div");
    const img = document.createElement("img");
    img.src = imgUrl;
    container.appendChild(img)
    return container;
  }
}
