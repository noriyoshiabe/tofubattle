import "./main.scss";
import Router from "./Router";
import TopViewController from "./TopViewController";
import RoomViewController from "./RoomViewController";
import NotFoundViewController from "./NotFoundViewController";

new Router([
  { pathname: "/",     controllerClass: TopViewController,      },
  { pathname: "/room", controllerClass: RoomViewController,     },
  { pathname: "*",     controllerClass: NotFoundViewController, },
]).start();
