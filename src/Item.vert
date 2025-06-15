attribute vec3 position;
attribute vec3 normal;

attribute mat4 modelMatrix;

uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform mat4 normalMatrix;

varying lowp vec3 _lighting;

void main() {
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);

  highp vec3 ambientLight = vec3(0.6, 0.6, 0.6);
  highp vec3 directionalLightColor = vec3(0.5, 0.5, 0.75);
  highp vec3 directionalVector = vec3(0.85, 0.8, 0.75);
  highp vec4 transformedNormal = normalMatrix * vec4(normal, 1.0);

  highp float directional = max(dot(transformedNormal.xyz, directionalVector), 0.0);
  _lighting = ambientLight + (directionalLightColor * directional);
}
