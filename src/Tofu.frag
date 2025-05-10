varying lowp vec4 vColor;
uniform int uState;

void main() {
  if (0 == uState) {
    gl_FragColor = vColor;
  }
  else if (1 == uState) {
    gl_FragColor = vec4(1, 0, 0, 1);
  }
  else if (2 == uState) {
    gl_FragColor = vec4(0, 0, 0, 0);
  }
}
