attribute vec3 position;
attribute vec3 instancePosition;
attribute float bulletType;

uniform mat4 projectViewMatrix;

varying float _bulletType;

void main() {
  gl_Position = projectViewMatrix * vec4(position + instancePosition, 1.0);
  gl_PointSize = 20.0;
  _bulletType = bulletType;
}
