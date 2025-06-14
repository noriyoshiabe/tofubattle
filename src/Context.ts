import Engine from "./Engine";
import Server from "./Server";
import { Setting } from "./Setting";

import StageRenderer from "./StageRenderer";
import AxisRenderer from "./AxisRenderer";
import TofuRenderer from "./TofuRenderer";
import InfoTipRenderer from "./InfoTipRenderer";
import DamageDisplayRenderer from "./DamageDisplayRenderer";
import ShotRenderer from "./ShotRenderer";

export type Context = {
  ge: Engine;
  srv: Server;
  setting: Setting;
};

export function createContext(): Context {
  const setting = new Setting();
  const srv = new Server(setting);
  const ge = new Engine(setting);

  ge.registerRenderer(new StageRenderer(ge));
  ge.registerRenderer(new AxisRenderer(ge));
  ge.registerRenderer(new ShotRenderer(ge));
  ge.registerRenderer(new TofuRenderer(ge));
  ge.registerRenderer(new InfoTipRenderer(ge));
  ge.registerRenderer(new DamageDisplayRenderer(ge));

  return {
    ge,
    srv,
    setting,
  };
};
