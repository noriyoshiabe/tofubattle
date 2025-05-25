varying lowp vec4 vColor;
varying highp vec3 vLighting;
uniform int uState;
uniform lowp float uAlpha;
uniform int uHue;

precision mediump float;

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
  if (1 == uState) {
    gl_FragColor = vec4(vec3(1, 0, 0) * vLighting, vColor.a);
  } else {
    if (0 == uHue) {
      gl_FragColor = vec4(vColor.rgb * vLighting, vColor.a * uAlpha);
    } else {
      gl_FragColor = vec4(hsvToRgb(uHue, 0.15, 1.0) * vLighting, vColor.a * uAlpha);
    }
  }
}
