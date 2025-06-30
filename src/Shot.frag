varying lowp float _bulletType;

void main() {
  if (1 == int(_bulletType)) {
    gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);
  } else {
    gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0);
  }
}
