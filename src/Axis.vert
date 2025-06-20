attribute vec3 position;
attribute vec4 color;

uniform mat4 modelMatrix;
uniform mat4 projectViewMatrix;

varying lowp vec4 _color;

void main() {
  gl_Position = projectViewMatrix * modelMatrix * vec4(position, 1.0);
  _color = color;
}
