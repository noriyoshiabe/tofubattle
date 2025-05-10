attribute vec4 aVertexPosition;
attribute vec4 aVertexColor;
attribute vec4 aInstancePosition;

uniform mat4 uModelMatrix;
uniform mat4 uViewMatrix;
uniform mat4 uProjectionMatrix;

varying lowp vec4 vColor;

void main() {
  gl_Position = uProjectionMatrix * uViewMatrix * uModelMatrix * (aVertexPosition + aInstancePosition);
  vColor = aVertexColor;
}
