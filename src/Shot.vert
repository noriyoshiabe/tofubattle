attribute vec3 position;
attribute vec4 color;
attribute vec3 instancePosition;

uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

varying lowp vec4 _color;

void main() {
  gl_Position = projectionMatrix * viewMatrix * vec4(position + instancePosition, 1.0);
  gl_PointSize = 20.0;
  _color = color;
}
