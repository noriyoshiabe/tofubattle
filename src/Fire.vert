attribute vec3 position;
attribute mat4 modelMatrix;

uniform mat4 projectViewMatrix;

varying vec3 _position;

void main() {
  gl_Position = projectViewMatrix * modelMatrix * vec4(position, 1.0);
  _position = position;
}
