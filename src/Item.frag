varying highp vec3 _lighting;

precision mediump float;

void main() {
  vec4 color = vec4(1, 1, 1, 1);
  gl_FragColor = vec4(color.rgb * _lighting, color.a);
}
