import Session from "./Session";
import Server from "./Server";

export default class Analytics {
  static postEvent(event: string, extra?: Record<string, any>) {
    const payload = JSON.stringify({
      event,
      device_id: Session.deviceId,
      url: location.pathname + location.search + location.hash,
      extra,
    });

    navigator.sendBeacon(Server.apiURL + "/api/analytics", payload);
  }
}
