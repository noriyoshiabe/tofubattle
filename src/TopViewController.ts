import { ulid } from "ulid";
import "./TopView.scss";
import html from "./TopView.html?raw";
import type { ViewController } from "./ViewController";
import { elementFromHTML, nullAs, bindAttributes, debounce } from "./Util";
import logoImgUrl from "./assets/logo.svg";
import type { Context } from "./Context";

type User = {
  id: string;
  nickname: string;
};

export default class TopViewController implements ViewController {
  el: HTMLElement;
  logo = nullAs<HTMLImageElement>();
  version = nullAs<HTMLElement>();
  roomId = nullAs<HTMLInputElement>();
  status = nullAs<HTMLElement>();
  users = nullAs<HTMLElement>();
  enterRoom = nullAs<HTMLAnchorElement>();

  ctx: Context;
  requestSeq: number = 0;

  constructor(ctx: Context) {
    this.ctx = ctx;

    this.el = elementFromHTML<HTMLElement>(html);

    this.onRoomIdInput = debounce(this.onRoomIdInput.bind(this), 500);

    bindAttributes(this, this.el);

    this.logo.src = logoImgUrl;
    this.version.innerText = "Version " + __VERSION__;
    this.roomId.value = localStorage.getItem("lastRoomId") || "";
    this.users.classList.add("--hidden");
    this.enterRoom.classList.add("--hidden");

    this.updateRoomId = this.updateRoomId.bind(this);

    window.addEventListener("pageshow", this.updateRoomId);
  }

  async viewWillAppear() {
    await this.update(++this.requestSeq);
  }

  async viewDidAppear() {
    this.ctx.settingModal.inRoom = false;
    this.ctx.settingModal.hidden = true;
    this.el.appendChild(this.ctx.settingModal.el);
  }

  updateRoomId(e: PageTransitionEvent) {
    if (e.persisted) {
      if (!this.roomId.value) {
        this.enterRoom.href = "/room#" + ulid();
      }
    }
  }

  async update(seq: number) {
    if (this.roomId.value) {
      const roomId = this.roomId.value;

      let users = await fetch(`/api/rooms/${roomId}/users`).then((r) => r.json()).catch(() => []) as User[];
      const selfId = localStorage.getItem("id");
      users = users.filter((u) => u.id != selfId);
      if (seq != this.requestSeq) {
        return;
      }

      if (users.length) {
        if (users.length == 1) {
          this.status.innerText = users.length + " user is playing.";
        } else {
          this.status.innerText = users.length + " users are playing.";
        }

        while (this.users.lastChild) {
          this.users.removeChild(this.users.lastChild);
        }

        users.forEach((u) => {
          const li = document.createElement("li");
          li.innerText = u.nickname;
          this.users.appendChild(li);
        });

        this.users.classList.remove("--hidden");
        this.enterRoom.innerText = "Join if it's okay.";
      } else {
        this.status.innerText = "This ID is not in use now.";
        this.users.classList.add("--hidden");
        this.enterRoom.innerText = "Create room.";
      }

      this.status.classList.remove("--hidden");
      this.enterRoom.classList.remove("--hidden");
      this.enterRoom.href = "/room#" + roomId;
    } else {
      this.status.classList.add("--hidden");
      this.users.classList.add("--hidden");
      this.enterRoom.classList.remove("--hidden");
      this.enterRoom.innerText = "Or create by random ID.";
      this.enterRoom.href = "/room#" + ulid();
    }
  }

  onRoomIdInput(_: Event) {
    (async () => {
      await this.update(++this.requestSeq);
    })();
  }

  onRoomIdKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter") {
      this.roomId.blur();
    }
  }

  onEnterRoomClick(_: Event) {
    localStorage.setItem("lastRoomId", this.roomId.value);
  }
}
