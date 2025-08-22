precision mediump float;

varying vec3 _normal;
varying vec3 _position;
varying vec2 _textureCoord;

uniform sampler2D texture;
uniform float metallicFactor;
uniform float roughnessFactor;

void main() {
  vec4 baseColorFactor = texture2D(texture, _textureCoord);

  vec3 lightDirection = vec3(-3.5, 10, -3.5);
  vec3 lightColor = vec3(1.0, 1.0, 1.45) * 1.2;
  vec3 viewPosition = vec3(-100, 100, -100);

  gl_FragColor = pbrMatrial(_position, _normal, baseColorFactor, metallicFactor, roughnessFactor, lightDirection, lightColor, viewPosition);
}
