import { ulid } from "ulid";
import "./TopView.scss";
import html from "./TopView.html?raw";
import type { ViewController } from "./ViewController";
import { elementFromHTML, nullAs, bindAttributes, debounce } from "./Util";
import logoImgUrl from "./assets/logo.svg";
import type { Context } from "./Context";
import StageFactory from "./StageFactory";

type User = {
  id: string;
  nickname: string;
};

type Room = {
  id: string;
  stage_id: string;
  users: User[];
}

export default class TopViewController implements ViewController {
  el: HTMLElement;
  preview: HTMLElement;
  logo = nullAs<HTMLImageElement>();
  version = nullAs<HTMLElement>();
  roomId = nullAs<HTMLInputElement>();
  status = nullAs<HTMLElement>();
  users = nullAs<HTMLElement>();
  enterRoom = nullAs<HTMLAnchorElement>();
  createRoom = nullAs<HTMLAnchorElement>();
  stageSelection = nullAs<HTMLElement>();
  stage1 = nullAs<HTMLAnchorElement>();
  stage2 = nullAs<HTMLAnchorElement>();
  stage3 = nullAs<HTMLAnchorElement>();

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
    this.createRoom.classList.add("--hidden");
    this.stageSelection.classList.add("--hidden");
  }

  async viewWillAppear() {
    const { ge } = this.ctx;

    const stage = StageFactory.create(ge, 1);
    ge.appendModel(stage);
    ge.controller.enable = false;
    ge.run();

    await this.update(++this.requestSeq);
  }

  async viewDidAppear() {
    this.preview.appendChild(this.ctx.ge.el);
  }

  async viewWillDisappear() {
    this.ctx.ge.exit();
  }

  async update(seq: number) {
    if (this.roomId.value) {
      const roomId = this.roomId.value;

      const room = await fetch(`/api/rooms/${roomId}`).then((r) => r.json()).catch(() => ({ users: [], stage_id: 1 })) as Room;

      const selfId = localStorage.getItem("id");
      const users = room.users.filter((u) => u.id != selfId);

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
        this.enterRoom.classList.remove("--hidden");
        this.createRoom.classList.add("--hidden");
        this.enterRoom.href = `/room?s=${room.stage_id}#${roomId}`;
      } else {
        this.status.innerText = "This ID is not in use now.";
        this.users.classList.add("--hidden");
        this.createRoom.innerText = "Create room.";
        this.createRoom.classList.remove("--hidden");
        this.enterRoom.classList.add("--hidden");
      }

      this.status.classList.remove("--hidden");
    } else {
      this.status.classList.add("--hidden");
      this.users.classList.add("--hidden");
      this.enterRoom.classList.add("--hidden");
      this.createRoom.classList.remove("--hidden");
      this.createRoom.innerText = "Or create by random ID.";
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

  onCreateRoomClick(_: Event) {
    const roomId = this.roomId.value || ulid();
    this.stage1.href = `/room?s=1#${roomId}`;
    this.stage2.href = `/room?s=2#${roomId}`;
    this.stage3.href = `/room?s=3#${roomId}`;
    this.stageSelection.classList.remove("--hidden");
  }

  onCancelStageSelection(_: Event) {
    this.stageSelection.classList.add("--hidden");
  }

  onClickStageLink(_: Event) {
    this.stageSelection.classList.add("--hidden");
    localStorage.setItem("lastRoomId", this.roomId.value);
  }
}
