varying lowp vec3 _lighting;

precision mediump float;

void main() {
  vec4 color = vec4(0.25, 0.25, 0.25, 1.0);
  gl_FragColor = vec4(color.rgb * _lighting, color.a);
}
