attribute vec3 aVertexPosition;
attribute vec3 aInstancePosition;

uniform mat4 uViewMatrix;
uniform mat4 uProjectionMatrix;

void main() {
  gl_Position = uProjectionMatrix * uViewMatrix * vec4(aVertexPosition + aInstancePosition, 1.0);
  gl_PointSize = 10.0;
}
