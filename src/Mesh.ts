import { Vector3 } from "./Matrix";

export type Mesh = {
  position: number[];
  normal: number[];
  index: number[];
};

export function createSphereMesh({
  radius,
  widthSegments,
  heightSegments,
}: {
  radius: number,
  widthSegments: number,
  heightSegments: number,
}) {
  const vertex = new Vector3();
  const normal = new Vector3();

  const phiStart = 0;
  const phiLength = Math.PI * 2;
  const thetaStart = 0;
  const thetaLength = Math.PI;

  const indices = [];
  const vertices = [];
  const normals = [];

  let index = 0;
  const grid = [];

  for (let iy = 0; iy <= heightSegments; iy++) {
    const verticesRow = [];
    const v = iy / heightSegments;

    for (let ix = 0; ix <= widthSegments; ix++) {
      const u = ix / widthSegments;

      vertex.x = - radius * Math.cos(phiStart + u * phiLength) * Math.sin(thetaStart + v * thetaLength);
      vertex.y = radius * Math.cos(thetaStart + v * thetaLength);
      vertex.z = radius * Math.sin(phiStart + u * phiLength) * Math.sin(thetaStart + v * thetaLength);

      vertices.push(vertex.x, vertex.y, vertex.z);

      normal.copy(vertex).normalize();
      normals.push(normal.x, normal.y, normal.z);

      verticesRow.push(index++);
    }

    grid.push(verticesRow);
  }

  for (let iy = 0; iy < heightSegments; iy++) {
    for (let ix = 0; ix < widthSegments; ix++) {
      const a = grid[iy][ix + 1];
      const b = grid[iy][ix];
      const c = grid[iy + 1][ix];
      const d = grid[iy + 1][ix + 1];

      if (iy !== 0) {
        indices.push(a, b, d);
      }
      if (iy !== heightSegments - 1) {
        indices.push(b, c, d);
      }
    }
  }

  return {
    position: vertices,
    normal: normals,
    index: indices,
  };
}
