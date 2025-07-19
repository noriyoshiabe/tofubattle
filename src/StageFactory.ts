import Engine from "./Engine";
import SpaceStage from "./SpaceStage";
import ManaitaStage from "./ManaitaStage";
import WokStage from "./WokStage";

export const StageID = {
  Space: "Space",
  Manaita: "Manaita",
  Wok: "Wok",

  next(stageId: string) {
    switch (stageId) {
    case StageID.Space:
      return StageID.Manaita;
    case StageID.Manaita:
      return StageID.Wok;
    case StageID.Wok:
      return StageID.Space;
    default:
      return StageID.Space;
    }
  },

  isValid(stageId: string) {
    return Object.values(this).includes(stageId);
  },
};
export type StageID = typeof StageID[keyof typeof StageID];

export default class StageFactory {
  static create(ge: Engine, stageId: string) {
    switch (stageId) {
    case StageID.Space:
      return new SpaceStage(ge);
    case StageID.Manaita:
      return new ManaitaStage(ge);
    case StageID.Wok:
      return new WokStage(ge);
    default:
      return new SpaceStage(ge);
    }
  }
}
