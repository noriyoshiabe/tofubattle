import Engine from "./Engine";
import Server from "./Server";
import Setting from "./Setting";
import Config from "./Config";

import SpaceStageRenderer from "./SpaceStageRenderer";
import CircleStageRenderer from "./CircleStageRenderer";
import BoardStageRenderer from "./BoardStageRenderer";
import KnifeRenderer from "./KnifeRenderer";
import BowlStageRenderer from "./BowlStageRenderer";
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
};

export function createContext(): Context {
  const setting = new Setting();
  const config = new Config();
  const srv = new Server(setting, config);
  const ge = new Engine(setting, config);

  ge.registerRenderer(new SpaceStageRenderer(ge));
  ge.registerRenderer(new CircleStageRenderer(ge));
  ge.registerRenderer(new BoardStageRenderer(ge));
  ge.registerRenderer(new KnifeRenderer(ge));
  ge.registerRenderer(new BowlStageRenderer(ge));
  ge.registerRenderer(new AxisRenderer(ge));
  ge.registerRenderer(new ShotRenderer(ge));
  ge.registerRenderer(new TofuRenderer(ge));
  ge.registerRenderer(new InfoTipRenderer(ge));
  ge.registerRenderer(new DamageDisplayRenderer(ge));
  ge.registerRenderer(new AbilityRenderer(ge));
  ge.registerRenderer(new KillCountDisplayRenderer(ge));
  ge.registerRenderer(new RankingRenderer(ge));
  ge.registerRenderer(new FieldMapRenderer(ge));

  return {
    ge,
    srv,
    setting,
    config,
  };
};
