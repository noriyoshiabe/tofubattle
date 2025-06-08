import RoomViewController from "./RoomViewController";

document.body.style.margin = "0";

const roomViewController = new RoomViewController();
roomViewController.viewWillAppear();
document.body.appendChild(roomViewController.el);
