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
      down: 25,
      up: 75,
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
      down: 25,
      up: 75,
    }
  };

  autoFire: {
    enable: boolean;
    interval: number;
  } = {
    enable: true,
    interval: 125,
  };

  autoRecovery: {
    enable: boolean;
    interval: number;
  } = {
    enable: true,
    interval: 200,
  };
}
