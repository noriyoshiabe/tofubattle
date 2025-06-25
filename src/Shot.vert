attribute vec3 position;
attribute vec3 instancePosition;

uniform mat4 projectViewMatrix;

void main() {
  gl_Position = projectViewMatrix * vec4(position + instancePosition, 1.0);
  gl_PointSize = 20.0;
}
