precision mediump float;

varying vec3 _normal;
varying vec3 _position;

uniform vec4 baseColorFactor;
uniform float metallicFactor;
uniform float roughnessFactor;

void main() {
  vec3 lightDirection = vec3(-20, 20, 20);
  vec3 lightColor = vec3(1.0, 1.0, 1.0) * 4.0;
  vec3 viewPosition = vec3(-20, 20, -20);

  // Normalize
  vec3 N = normalize(_normal);
  vec3 L = normalize(lightDirection);
  vec3 V = normalize(viewPosition - _position);

  // Diffuse
  vec3 albedo = baseColorFactor.rgb;
  vec3 diffuseColor = albedo * (1.0 - metallicFactor);
  vec3 diffuse = lightColor * diffuseColor * max(dot(N, L), 0.0);

  // Specular (Micro facet)

  // Half vector
  vec3 H = normalize(L + V);
  float NdotH = max(dot(N, H), 0.0);
  float NdotL = max(dot(N, L), 0.0);
  float NdotV = max(dot(N, V), 0.0);

  // Normal Distribution Function - Trowbridge-Reitz GGX
  float alpha = roughnessFactor * roughnessFactor;
  float alpha2 = alpha * alpha;
  float denom = NdotH * NdotH * (alpha2 - 1.0) + 1.0;
  float D = alpha2 / (3.14159 * denom * denom);

  // Geometric Attenuation - Schlick-GGX
  float k = (roughnessFactor + 1.0) * (roughnessFactor + 1.0) / 8.0;
  float G = (NdotL / (NdotL * (1.0 - k) + k)) * (NdotV / (NdotV * (1.0 - k) + k));

  // Fresnel - Schlick approximation
  vec3 F0 = vec3(0.04);
  F0 = mix(F0, albedo, metallicFactor);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - NdotV, 5.0);

  vec3 specular = D * G * F / (4.0 * NdotL * NdotV);

  vec3 finalColor = diffuse + lightColor * specular;

  gl_FragColor = vec4(finalColor, baseColorFactor.a);
}
