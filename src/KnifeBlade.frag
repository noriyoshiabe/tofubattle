precision mediump float;

varying vec3 _normal;
varying vec3 _position;

void main() {
  vec4 color = vec4(0.5, 0.5, 0.5, 1.0);

  vec3 ambientLightColor = vec3(0.45, 0.45, 0.5);
  vec3 directionalLightColor = vec3(1.0, 1.0, 1.0);

  // Tricky method for expressing glossiness
  vec3 directionalVector = _position * vec3(0, 0.5, 0);

  gl_FragColor = directionalLighting(_normal, color, ambientLightColor, directionalLightColor, directionalVector);
}
