attribute vec3 position;
attribute vec3 normal;

attribute mat4 modelMatrix;

attribute float state;
attribute float damage;
attribute float alpha;
attribute float hue;

uniform mat4 projectViewMatrix;

varying vec3 _normal;

varying float _state;
varying float _damage;
varying float _alpha;
varying float _hue;

void main() {
  gl_Position = projectViewMatrix * modelMatrix * vec4(position, 1.0);

  _normal = normal;

  _state = state;
  _damage = damage;
  _alpha = alpha;
  _hue = hue;
}
