attribute vec3 position;
attribute vec2 textureCoord;

attribute mat4 modelMatrix;
attribute vec2 textureOffset;
attribute float alpha;

uniform mat4 projectViewMatrix;

varying vec2 _textureCoord;
varying float _alpha;

void main() {
  gl_Position = projectViewMatrix * modelMatrix * vec4(position, 1.0);
  _textureCoord = textureCoord + textureOffset;
  _alpha = alpha;
}
