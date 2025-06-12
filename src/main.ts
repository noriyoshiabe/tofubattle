import "./main.scss";
import Router from "./Router";
import TopViewController from "./TopViewController";
import RoomViewController from "./RoomViewController";
import NotFoundViewController from "./NotFoundViewController";
import { createContext } from "./Context";

const ctx = createContext();

new Router([
  { pathname: "/",     controller: new TopViewController(ctx),      },
  { pathname: "/room", controller: new RoomViewController(ctx),     },
  { pathname: "*",     controller: new NotFoundViewController(ctx), },
]).start();
