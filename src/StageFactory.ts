import Engine from "./Engine";
import SpaceStage from "./SpaceStage";
import CircleStage from "./CircleStage";
import BowlStage from "./BowlStage";

export default class StageFactory {
  static create(ge: Engine, stageId: number) {
    switch (stageId) {
    case 1:
      return new SpaceStage(ge);
    case 2:
      return new CircleStage(ge);
    case 3:
      return new BowlStage(ge);
    default:
      return null;
    }
  }
}
