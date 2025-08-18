attribute vec3 position;
attribute vec3 normal;
attribute vec2 textureCoord;

uniform mat4 modelMatrix;
uniform mat4 transformMatrix;
uniform mat4 projectViewMatrix;
uniform mat4 normalMatrix;

varying lowp vec3 _lighting;
varying lowp vec2 _textureCoord;

void main() {
  gl_Position = projectViewMatrix * modelMatrix * transformMatrix * vec4(position, 1.0);

  highp vec3 ambientLight = vec3(0.4, 0.4, 0.55);
  highp vec3 directionalLightColor = vec3(0.5, 0.5, 0.75);
  highp vec3 directionalVector = vec3(0.85, 0.8, 0.75);
  highp vec4 transformedNormal = normalMatrix * transformMatrix * vec4(normal, 1.0);

  highp float directional = max(dot(transformedNormal.xyz, directionalVector), 0.0);
  _lighting = ambientLight + (directionalLightColor * directional);

  _textureCoord = textureCoord;
}
