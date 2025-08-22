precision mediump float;

varying vec3 _normal;
varying vec3 _position;

uniform vec4 baseColorFactor;
uniform float metallicFactor;
uniform float roughnessFactor;

void main() {
  vec3 lightDirection = vec3(20, 0, -15);
  vec3 lightColor = vec3(1.0, 1.0, 1.0) * 10.0;
  vec3 viewPosition = vec3(-100, 100, -100);

  gl_FragColor = pbrMatrial(_position, _normal, baseColorFactor, metallicFactor, roughnessFactor, lightDirection, lightColor, viewPosition);
}
