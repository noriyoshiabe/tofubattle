attribute vec3 aVertexPosition;
attribute vec4 aVertexColor;
attribute vec3 aInstancePosition;

uniform mat4 uModelMatrix;
uniform mat4 uViewMatrix;
uniform mat4 uProjectionMatrix;

varying lowp vec4 vColor;

void main() {
  gl_Position = uProjectionMatrix * uViewMatrix * uModelMatrix * vec4(aVertexPosition + aInstancePosition, 1.0);
  vColor = aVertexColor;
}
