varying lowp vec3 _lighting;
varying lowp vec2 _textureCoord;

uniform sampler2D texture;

precision mediump float;

void main() {
  vec4 color = texture2D(texture, _textureCoord);
  gl_FragColor = vec4(color.rgb * _lighting, color.a);
}
