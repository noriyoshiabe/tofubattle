varying lowp float _alpha;
varying lowp vec2 _textureCoord;

uniform sampler2D texture;

precision mediump float;

void main() {
  vec4 color = texture2D(texture, _textureCoord);
  gl_FragColor = vec4(color.rgb, color.a * _alpha);

  if (gl_FragColor.a == 0.0) {
    discard;
  }
}
