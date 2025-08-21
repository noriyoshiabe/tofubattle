export default class Config {
  player: {
    speed: {
      default: number;
      down: number;
      up: number;
    };
  } = {
    speed: {
      default: 50,
      down: 20,
      up: 70,
    }
  };

  shot: {
    speed: {
      default: number;
      down: number;
      up: number;
    };
  } = {
    speed: {
      default: 50,
      down: 10,
      up: 70,
    }
  };

  autoFire: {
    interval: number;
  } = {
    interval: 125,
  };

  autoRecovery: {
    interval: number;
  } = {
    interval: 200,
  };

  movingCycle: {
    knife: number;
  } = {
    knife: 8000,
  };
}
