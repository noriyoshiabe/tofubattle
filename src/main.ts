import "./main.scss";
import Router from "./Router";
import TopViewController from "./TopViewController";
import RoomViewController from "./RoomViewController";
import NotFoundViewController from "./NotFoundViewController";

new Router([
  { pathname: "/",     controller: new TopViewController(),      },
  { pathname: "/room", controller: new RoomViewController(),     },
  { pathname: "*",     controller: new NotFoundViewController(), },
]).start();
