attribute vec3 vertexPosition;
attribute vec4 vertexColor;
attribute vec3 instancePosition;

uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

varying lowp vec4 color;

void main() {
  gl_Position = projectionMatrix * viewMatrix * vec4(vertexPosition + instancePosition, 1.0);
  gl_PointSize = 20.0;
  color = vertexColor;
}
