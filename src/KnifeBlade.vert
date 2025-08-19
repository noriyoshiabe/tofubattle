attribute vec3 position;
attribute vec3 normal;

uniform mat4 modelMatrix;
uniform mat4 transformMatrix;
uniform mat4 projectViewMatrix;
uniform mat4 normalMatrix;

varying lowp vec3 _lighting;

void main() {
  gl_Position = projectViewMatrix * modelMatrix * transformMatrix * vec4(position, 1.0);

  highp vec3 ambientLight = vec3(0.3, 0.3, 0.3);
  highp vec3 directionalLightColor = vec3(1.0, 1.0, 1.0);
  highp vec3 directionalVector = vec3(0, 0, -1) - (transformMatrix * vec4(position, 1.0)).xyz;
  highp vec4 transformedNormal = normalMatrix * transformMatrix * vec4(normal, 1.0);

  highp float directional = max(dot(transformedNormal.xyz, directionalVector), 0.0);
  _lighting = ambientLight + (directionalLightColor * directional);
}
