precision highp float;

uniform float time;

varying vec3 _position;

vec2 random2(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);

  return mix(mix(dot(random2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
                 dot(random2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
             mix(dot(random2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
                 dot(random2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p, float frequency, float amplitude) {
  float total = 0.0;

  for (int i = 0; i < 5; i++) {
    total += noise(p * frequency) * amplitude;
    frequency *= 2.0;
    amplitude *= 0.5;
  }

  return total;
}

void main() {
  vec2 uv = vec2((_position.x + 1.0) / 2.0, (_position.z + 1.0) / 2.0);

  vec2 p = uv * 8.0;
  p.y += time * 0.5;

  float shimmer1 = smoothstep(0., 1., fbm(p, 5.0, 0.5));
  float shimmer2 = smoothstep(0., 1., fbm(p, 1.0, 0.25)) * 2.;
  vec3 color = vec3(0.3, 0.3, 0.4) + shimmer1 + shimmer2;

  float edgeAlpha = distance(vec2(0, 0), _position.xz);
  edgeAlpha = (1.0 - pow(edgeAlpha, 30.)) * 0.5;

  gl_FragColor = vec4(color.rgb, edgeAlpha);
}
