attribute vec3 position;
attribute vec3 normal;

uniform mat4 modelMatrix;
uniform mat4 projectViewMatrix;
uniform mat4 transformMatrix;

varying vec3 _normal;
varying vec3 _position;

void main() {
  gl_Position = projectViewMatrix * modelMatrix * transformMatrix * vec4(position, 1.0);

  // Tricky method for expressing glossiness
  _normal = normalize(vec3(1, 1, -1) * (transformMatrix * vec4(normal, 1.0)).xyz);
  _position = (transformMatrix * vec4(position, 1.0)).xyz;
}
