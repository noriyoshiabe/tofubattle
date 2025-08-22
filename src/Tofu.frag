precision mediump float;

varying vec3 _normal;

varying float _state;
varying float _damage;
varying float _alpha;
varying float _hue;

vec3 hsvToRgb(int h, float s, float v) {
  // h: 0 - 360, s: 0.0 - 1.0, v: 0.0 - 1.0
  float c = s; // float c = v * s;
  float h2 = float(h) / 60.0;
  float x = c * (1.0 - abs(mod(h2, 2.0) - 1.0));
  vec3 rgb = (v - c) * vec3(1.0, 1.0, 1.0);

  if (0.0 <= h2 && h2 < 1.0) {
    rgb += vec3(c, x, 0.0);
  } else if (1.0 <= h2 && h2 < 2.0) {
    rgb += vec3(x, c, 0.0);
  } else if (2.0 <= h2 && h2 < 3.0) {
    rgb += vec3(0.0, c, x);
  } else if (3.0 <= h2 && h2 < 4.0) {
    rgb += vec3(0.0, x, c);
  } else if (4.0 <= h2 && h2 < 5.0) {
    rgb += vec3(x, 0.0, c);
  } else if (5.0 <= h2 && h2 < 7.0) {
    rgb += vec3(c, 0.0, x);
  }

  return rgb;
}

void main() {
  vec4 color;

  if (1 == int(_state) && 5 <= int(_damage)) {
    color = vec4(1.0, 0.0, 0.0, _alpha);
  } else {
    if (0 == int(_hue)) {
      color = vec4(1.0, 1.0, 1.0, _alpha);
    } else {
      color = vec4(hsvToRgb(int(_hue), 0.15, 1.0), _alpha);
    }
  }

  vec3 ambientLightColor = vec3(0.6, 0.6, 0.6);
  vec3 directionalLightColor = vec3(0.5, 0.5, 0.75);
  vec3 directionalVector = vec3(-0.6, 2, -0.4);

  gl_FragColor = directionalLighting(_normal, color, ambientLightColor, directionalLightColor, directionalVector);

  if (gl_FragColor.a == 0.0) {
    discard;
  }
}
