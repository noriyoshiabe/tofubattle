varying lowp vec4 vColor;
uniform int uState;

void main() {
  if (0 == uState) {
    gl_FragColor = vColor;
  } else {
    gl_FragColor = vec4(0.8, 0.8, 1, 1);
  }
}
