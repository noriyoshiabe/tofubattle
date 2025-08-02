import Engine from "./Engine";
import Model from "./Model";
import Tofu from "./Tofu";
import RankingRenderer from "./RankingRenderer";

export default class Ranking extends Model {
  target: Tofu;
  rank: number = 0;

  constructor(ge: Engine, target: Tofu) {
    super(ge);
    this.target = target;
    this.rendererClass = RankingRenderer;
  }

  updateRank() {
    const users: Tofu[] = this.ge.queryModelsByTag<Tofu>("Tofu");

    users.sort((a, b) => {
      if (a.killCount != b.killCount) {
        return b.killCount - a.killCount;
      } else {
        return a.killCountUpdatedAt - b.killCountUpdatedAt;
      }
    });

    users.forEach((user, index) => {
      user.ranking.rank = index + 1;
    });
  }

  get targetNotConnected() {
    return this.target.constructor.name == "Enemy" && // Avoid the error "ReferenceError: Cannot access uninitialized"
      !(this.target as any).connected;
  }
}
