#version 300 es
precision highp float;

out vec4 fragColor;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_hemoglobinGdL;
uniform float u_inrCoagState;
uniform float u_venousRefillSec;
uniform vec2 u_pointer;
uniform vec2 u_gyroTilt;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Biconcave discocyte erythrocyte (RBC) signed distance approximation
float rbcDisc(vec2 uv, vec2 center, float radius, float angle) {
  vec2 d = uv - center;
  float c = cos(angle);
  float s = sin(angle);
  vec2 r = vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  r.y *= 1.45; // perspective tilt
  float dist = length(r) / radius;
  float rim = smoothstep(1.0, 0.58, dist);
  float dimple = 1.0 - 0.42 * exp(-dist * dist * 5.2);
  return rim * dimple;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
  uv += (u_pointer - 0.5) * 0.04 + u_gyroTilt * 0.03;

  // Fåhræus-Lindqvist axial migration laminar velocity profile
  float flowSpeed = 0.22 + 0.08 * (1.0 - clamp((u_inrCoagState - 1.0) * 0.25, 0.0, 0.7));
  float axialProfile = 1.0 - 0.45 * uv.y * uv.y;

  // Color palette shifts with Hemoglobin (g/dL) and INR Coagulation State
  float hbNorm = clamp((u_hemoglobinGdL - 6.5) / 10.5, 0.0, 1.0);
  float coagAlert = clamp((u_inrCoagState - 3.2) / 2.5, 0.0, 1.0);

  vec3 bgDeep = mix(vec3(0.025, 0.055, 0.095), vec3(0.035, 0.02, 0.055), hbNorm);
  vec3 rbcColor = mix(vec3(0.18, 0.65, 0.82), vec3(0.95, 0.22, 0.36), hbNorm);
  rbcColor = mix(rbcColor, vec3(0.96, 0.62, 0.14), coagAlert * 0.55);

  vec3 col = bgDeep;

  // Render 18 flowing biconcave RBCs
  for (int i = 0; i < 18; i++) {
    float fi = float(i);
    float seed = hash21(vec2(fi, 13.7));
    float yPos = (seed - 0.5) * 1.35;
    float xPos = fract(seed * 3.17 + u_time * flowSpeed * axialProfile * (0.7 + 0.5 * seed)) * 2.8 - 1.4;
    float radius = 0.042 + 0.022 * fract(seed * 7.3);
    float angle = u_time * (0.4 + seed) + fi;

    float cell = rbcDisc(uv, vec2(xPos, yPos), radius, angle);
    col += rbcColor * cell * (0.28 + 0.25 * hbNorm);
  }

  // Subtle fibrin polymer meshwork when INR > 2.8 or venous reflux T90 < 15s
  float stasis = clamp((20.0 - u_venousRefillSec) / 15.0, 0.0, 1.0);
  float mesh = sin(uv.x * 18.0 + u_time * 0.6) * sin(uv.y * 18.0 - u_time * 0.4);
  col += vec3(0.04, 0.16, 0.22) * smoothstep(0.75, 0.98, mesh) * (0.15 + 0.35 * stasis);

  fragColor = vec4(col, 1.0);
}
