precision mediump float;

varying float _alpha;
varying vec2 _textureCoord;

uniform sampler2D texture;

void main() {
  vec4 color = texture2D(texture, _textureCoord);
  gl_FragColor = vec4(color.rgb, color.a * _alpha);

  if (gl_FragColor.a == 0.0) {
    discard;
  }
}
