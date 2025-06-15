precision mediump float;
uniform vec4 color;

varying highp vec3 _lighting;

void main() {
  gl_FragColor = vec4(color.rgb * _lighting, color.a);
}
