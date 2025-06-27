attribute vec3 position;

uniform mat4 modelMatrix;
uniform mat4 projectViewMatrix;

void main() {
  gl_Position = projectViewMatrix * modelMatrix * vec4(position, 1.0);
}
