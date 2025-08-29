import "./FieldMap.scss";
import Engine from "./Engine";
import { HTMLRenderer, type HTMLRenderView } from "./Renderer";
import FieldMap from "./FieldMap";
import Stage from "./Stage";
import { Vector3, Vector2, Matrix4 } from "./Matrix";
import { Path2D } from "./Path";
import Tofu, { TofuState } from "./Tofu";
import Item from "./Item";
import { AbilityType } from "./Ability";

class View implements HTMLRenderView<FieldMap> {
  el: HTMLElement;
  field: HTMLElement;
  projectionMatrix: Matrix4;
  viewMatrix: Matrix4;
  projectViewMatrix: Matrix4;
  _stage: Stage = null as unknown as Stage;

  viewWidth: number = 0;
  viewHeight: number = 0;

  users: Map<Tofu, HTMLElement> = new Map();
  items: Map<Item, HTMLElement> = new Map();

  constructor() {
    this.el = document.createElement("div");
    this.el.classList.add("FieldMap");

    this.field = document.createElement("div");
    this.field.classList.add("field");
    this.el.appendChild(this.field);

    this.projectionMatrix = new Matrix4();
    this.viewMatrix = new Matrix4();
    this.projectViewMatrix = new Matrix4();

    this.viewMatrix.lookAt([-1, 1, -1], [0, 0, 0], [0, 1, 0]);
  }

  reset() {
  }

  render(ge: Engine, _fieldMap: FieldMap) {
    const stage = ge.queryModelByTag<Stage>("Stage");

    if (this.viewWidth != this.el.clientWidth || this.viewHeight != this.el.clientHeight) {
      this.viewWidth = this.el.clientWidth;
      this.viewHeight = this.el.clientHeight;
    }

    if (this.viewWidth && this.viewHeight && this._stage != stage) {
      const aspect = (Math.sqrt(3) / 2 * 2) / 1;
      const scale = stage.fieldHorizontalRadius / aspect;
      this.projectionMatrix.ortho(-scale * aspect, scale * aspect, -scale, scale, 0, 100);
      this.projectViewMatrix.copy(this.projectionMatrix).multiply(this.viewMatrix);

      this.field.style.clipPath = this.makePath(stage);
      this.el.style.marginTop = stage.fieldYOffset + "px";

      this._stage = stage;
    }

    const users: Tofu[] = ge.queryModelsByTag<Tofu>("Tofu").filter((u) => u.ready && u.state != TofuState.Dead);
    const usersRemoved = new Set<Tofu>(Array.from(this.users.keys()));

    users.forEach((user) => {
      let el = this.users.get(user);
      if (!el) {
        el = document.createElement("span");
        el.classList.add("user");
        this.el.appendChild(el);
        this.users.set(user, el);
      }
      usersRemoved.delete(user);

      const position = user.position;
      position.y -= stage.yOffsetAccordingToXZ(position);
      const point = this.project(position);
      el.style.transform = point.cssTranslate;
      el.style.backgroundColor = this.backgroundColorForUser(user);

      if (user.state == TofuState.Dying) {
        if (100 > ge.now % 200) {
          el.classList.add("--blinking");
        } else {
          el.classList.remove("--blinking");
        }
      } else {
        el.classList.remove("--blinking");
      }
    });

    usersRemoved.forEach((user) => {
      const el = this.users.get(user);
      el && this.el.removeChild(el);
      this.users.delete(user);
    });

    const items: Item[] = ge.queryModels(Item);
    const itemsRemoved = new Set<Item>(Array.from(this.items.keys()));

    items.forEach((item) => {
      let el = this.items.get(item);
      if (!el) {
        el = document.createElement("span");
        el.classList.add("item");
        this.el.appendChild(el);
        this.items.set(item, el);
      }
      itemsRemoved.delete(item);

      const position = item.position;
      position.y -= stage.yOffsetAccordingToXZ(position);
      const point = this.project(position);
      el.style.transform = point.cssTranslate;
      el.style.backgroundColor = this.backgroundColorForItem(item);

      if (3000 >= item.ability.timeLeft) {
        if (100 < item.ability.timeLeft % 200) {
          el.classList.add("--blinking");
        } else {
          el.classList.remove("--blinking");
        }
      } else {
        el.classList.remove("--blinking");
      }
    });

    itemsRemoved.forEach((item) => {
      const el = this.items.get(item);
      el && this.el.removeChild(el);
      this.items.delete(item);
    });
  }

  makePath(stage: Stage) {
    const svgPaths = stage.fieldPaths.map((path3) => {
      const path2 = new Path2D([]);
      path2.points = path3.points.map((p) => {
        return this.project(p);
      });
      return path2.toSVGPath();
    });

    return `path("${svgPaths.join(" ")}")`;
  }

  project(worldPoint: Vector3) {
    let point = this.projectUnit(worldPoint);
    return new Vector2((point.x + 1) / 2 * this.viewWidth, (-point.y + 1) / 2 * this.viewHeight);
  }

  projectUnit(worldPoint: Vector3) {
    let point = worldPoint.clone();
    point.transformMat4(this.projectViewMatrix);
    return new Vector2(point.x, point.y);
  }

  backgroundColorForUser(user: Tofu) {
    return user.hue == 0 ? "rgb(255, 255, 255)" : `hsl(${user.hue}deg 100% 75%)`;
  }

  backgroundColorForItem(item: Item) {
    if (item.ability.question) {
      return "rgb(255, 255, 255)";
    } else {
      switch (item.ability.type) {
      case AbilityType.SpeedDown:
        return "rgb(0, 255, 0)";
      case AbilityType.SpeedUp:
        return "rgb(255, 128, 0)";
      case AbilityType.ShotGun:
        return "rgb(255, 200, 0)";
      case AbilityType.Shield:
        return "rgb(0, 255, 255)";
      case AbilityType.Magnum:
        return "rgb(255, 0, 0)";
      case AbilityType.AutoRecovery:
        return "rgb(200, 255, 0)";
      default:
        return "rgb(255, 255, 255)";
      }
    }
  }
}

export default class StageMapRenderer extends HTMLRenderer<FieldMap, View> {
  viewFactory() {
    return View;
  }
};
