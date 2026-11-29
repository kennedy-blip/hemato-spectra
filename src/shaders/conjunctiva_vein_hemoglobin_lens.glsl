#version 300 es
precision highp float;

out vec4 fragColor;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_rGreen545;
uniform float u_rRed630;
uniform float u_hbGdL;
uniform float u_mode; // 0 = Conjunctiva, 1 = Nailbed

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
  float r = length(uv);

  // Microvascular capillary plexus pattern
  float cap1 = sin(uv.x * 22.0 + sin(uv.y * 14.0 + u_time * 0.8)) * 0.5 + 0.5;
  float cap2 = cos(uv.y * 19.0 - sin(uv.x * 16.0 - u_time * 0.6)) * 0.5 + 0.5;
  float plexus = smoothstep(0.65, 0.98, cap1 * cap2);

  float hbNorm = clamp((u_hbGdL - 6.0) / 12.0, 0.0, 1.0);
  vec3 tissueBase = mix(vec3(0.88, 0.66, 0.62), vec3(0.82, 0.18, 0.26), hbNorm);
  vec3 vesselCol = mix(vec3(0.65, 0.25, 0.32), vec3(0.96, 0.12, 0.24), hbNorm);

  vec3 col = mix(tissueBase, vesselCol, plexus * 0.55);

  // Optical ROI vignette & Q-band spectral ring
  float ring = smoothstep(0.012, 0.0, abs(r - 0.36));
  col = mix(col, vec3(0.06, 0.72, 0.51), ring * 0.85);
  col *= smoothstep(0.68, 0.32, r);

  fragColor = vec4(col, 1.0);
}
