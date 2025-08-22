attribute vec3 position;
attribute vec3 normal;

uniform mat4 modelMatrix;
uniform mat4 projectViewMatrix;
uniform mat4 transformMatrix;
uniform mat4 normalMatrix;

varying vec3 _normal;
varying vec3 _position;

void main() {
  gl_Position = projectViewMatrix * modelMatrix * transformMatrix * vec4(position, 1.0);

  _normal = normalize((normalMatrix * vec4(normal, 1.0)).xyz);
  _position = (modelMatrix * transformMatrix * vec4(position, 1.0)).xyz;
}
