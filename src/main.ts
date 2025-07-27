import "./main.scss";
import Router from "./Router";
import TopViewController from "./TopViewController";
import OnlineViewController from "./OnlineViewController";
import RoomViewController from "./RoomViewController";
import SandboxViewController from "./SandboxViewController";
import TermsViewController from "./TermsViewController";
import NotFoundViewController from "./NotFoundViewController";
import { createContext } from "./Context";

const ctx = createContext();

const router = new Router();

router.routes["/"] = new TopViewController(router, ctx);
router.routes["/online"] = new OnlineViewController(router, ctx);
router.routes["/room"] = new RoomViewController(router, ctx);
router.routes["/sandbox"] = new SandboxViewController(router, ctx);
router.routes["/terms"] = new TermsViewController(router, ctx);
router.routes["*"] = new NotFoundViewController(router, ctx);

router.start();
