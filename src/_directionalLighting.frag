precision mediump float;

vec4 directionalLighting(vec3 normal, vec4 baseColorFactor,
    vec3 ambientLightColor, vec3 directionalLightColor, vec3 directionalVector) {

  float directional = max(dot(normal, directionalVector), 0.0);
  vec3 lighting = ambientLightColor + (directionalLightColor * directional);

  return vec4(baseColorFactor.rgb * lighting, baseColorFactor.a);
}
