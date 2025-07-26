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
    enable: false,
    interval: 200,
  };
}
