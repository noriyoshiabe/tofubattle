attribute vec3 position;
attribute vec3 normal;
attribute vec4 color;

attribute mat4 modelMatrix;
attribute lowp float state;
attribute lowp float damage;
attribute lowp float alpha;
attribute lowp float hue;

uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform mat4 normalMatrix;

varying lowp vec4 _color;
varying lowp vec3 _lighting;

varying lowp float _state;
varying lowp float _damage;
varying lowp float _alpha;
varying lowp float _hue;
varying mat4 _dummy;

void main() {
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  _color = color;

  highp vec3 ambientLight = vec3(0.6, 0.6, 0.6);
  highp vec3 directionalLightColor = vec3(0.5, 0.5, 0.75);
  highp vec3 directionalVector = vec3(0.85, 0.8, 0.75);
  highp vec4 transformedNormal = normalMatrix * vec4(normal, 1.0);

  highp float directional = max(dot(transformedNormal.xyz, directionalVector), 0.0);
  _lighting = ambientLight + (directionalLightColor * directional);

  _state = state;
  _damage = damage;
  _alpha = alpha;
  _hue = hue;
}
