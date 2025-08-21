attribute vec3 position;
attribute vec3 normal;

uniform mat4 modelMatrix;
uniform mat4 transformMatrix;
uniform mat4 projectViewMatrix;

varying vec3 _normal;
varying vec3 _position;

void main() {
  gl_Position = projectViewMatrix * modelMatrix * transformMatrix * vec4(position, 1.0);

  _normal = normalize((transformMatrix * vec4(normal, 1.0)).xyz);

  // Not apply for model movement to shading for now.
  //_position = (modelMatrix * transformMatrix * vec4(position, 1.0)).xyz;
  _position = vec3(0, 0, 0);
}
