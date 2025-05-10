varying lowp vec4 vColor;
varying highp vec3 vLighting;
uniform int uState;

void main() {
  if (0 == uState) {
    gl_FragColor = vec4(vColor.rgb * vLighting, vColor.a);
  }
  else if (1 == uState) {
    gl_FragColor = vec4(vec3(1, 0, 0) * vLighting, vColor.a);
  }
  else if (2 == uState) {
    gl_FragColor = vec4(0, 0, 0, 0);
  }
}
