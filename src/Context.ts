import Engine from "./Engine";
import Server from "./Server";
import Setting from "./Setting";
import Config from "./Config";
import Notification from "./Notification";

import SpaceStageRenderer from "./SpaceStageRenderer";
import ManaitaStageRenderer from "./ManaitaStageRenderer";
import KnifeRenderer from "./KnifeRenderer";
import WokStageRenderer from "./WokStageRenderer";
import FireRenderer from "./FireRenderer";
import WaterRenderer from "./WaterRenderer";
import AxisRenderer from "./AxisRenderer";
import ShotRenderer from "./ShotRenderer";
import TofuRenderer from "./TofuRenderer";
import InfoTipRenderer from "./InfoTipRenderer";
import DamageDisplayRenderer from "./DamageDisplayRenderer";
import AbilityRenderer from "./AbilityRenderer";
import KillCountDisplayRenderer from "./KillCountDisplayRenderer";
import RankingRenderer from "./RankingRenderer";
import FieldMapRenderer from "./FieldMapRenderer";

export type Context = {
  ge: Engine;
  srv: Server;
  setting: Setting;
  config: Config;
  notification: Notification;
};

export function createContext(): Context {
  const setting = new Setting();
  const config = new Config();
  const notification = new Notification();
  const srv = new Server(setting, config);
  const ge = new Engine(setting, config);

  ge.registerRenderer(new SpaceStageRenderer(ge));
  ge.registerRenderer(new ManaitaStageRenderer(ge));
  ge.registerRenderer(new KnifeRenderer(ge));
  ge.registerRenderer(new WokStageRenderer(ge));
  ge.registerRenderer(new FireRenderer(ge));
  ge.registerRenderer(new AxisRenderer(ge));
  ge.registerRenderer(new ShotRenderer(ge));
  ge.registerRenderer(new TofuRenderer(ge));
  ge.registerRenderer(new AbilityRenderer(ge));
  ge.registerRenderer(new WaterRenderer(ge));
  ge.registerRenderer(new InfoTipRenderer(ge));
  ge.registerRenderer(new DamageDisplayRenderer(ge));
  ge.registerRenderer(new KillCountDisplayRenderer(ge));
  ge.registerRenderer(new RankingRenderer(ge));
  ge.registerRenderer(new FieldMapRenderer(ge));

  return {
    ge,
    srv,
    setting,
    config,
    notification,
  };
};
