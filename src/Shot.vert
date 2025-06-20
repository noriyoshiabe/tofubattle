attribute vec3 position;
attribute vec4 color;
attribute vec3 instancePosition;

uniform mat4 projectViewMatrix;

varying lowp vec4 _color;

void main() {
  gl_Position = projectViewMatrix * vec4(position + instancePosition, 1.0);
  gl_PointSize = 20.0;
  _color = color;
}
