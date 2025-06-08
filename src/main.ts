import "./main.scss";
import TopViewController from "./TopViewController";
import RoomViewController from "./RoomViewController";
import Router from "./Router";

document.body.style.margin = "0";

new Router([
  { pathname: "/",     controller: new TopViewController(),  },
  { pathname: "/room", controller: new RoomViewController(), },
]).start();
