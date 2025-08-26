/*
 * Based on the method described on the following sites with some modifications.
 * - https://blog.fixermark.com/posts/2025/webgl-fire-shader-based-on-fbm/
 * - https://thebookofshaders.com/13/
 */

precision mediump float;

uniform float time;
 
varying vec3 _position;

float prand(vec2 lookup) {
  return fract(sin(dot(lookup, vec2(12.9898, 78.233))) * 43758.5453123);
}

float noise(vec2 x) {
  vec2 i = floor(x);
  vec2 f = fract(x);

  vec2 u = smoothstep(vec2(0,0), vec2(1., 1.), f);

  float ll = prand(i);
  float lr = prand(i + vec2(1.,0));
  float ul = prand(i + vec2(0,1.));
  float ur = prand(i + vec2(1., 1.));

  return mix(mix(ll, lr, u.x), mix(ul, ur, u.x), u.y);
}

float fbm(vec2 pos) {
  float value = 0.;

  float amplitude = 1.;

  for (int i = 0; i < 4; i++) {
    value += amplitude * noise(pos);
    pos *= 2.0;
    amplitude *= 0.5;
  }

  return value;
}

void main() {
  vec2 scaledCoord = vec2((_position.x + 1.0) / 2.0, (_position.y + 1.0) / 2.0);
  float u_flowRate = 7.0;

  vec2 fbmCoord = scaledCoord * vec2(10., 2.);

  fbmCoord += vec2(0, -time * u_flowRate);

  vec3 color = fbm(fbmCoord) * 2.5 * (1.0 - scaledCoord.y) * vec3(0.9765, 0.4784 - 0.2, 0. + 0.2);

  float edgeAlpha = (1.0 - abs(_position.x)) * (1.0 - abs(_position.y));

  gl_FragColor = vec4(color, length(color) * edgeAlpha);
}
