export const CYP2C9_GENOTYPES = [
  { id: '*1/*1', label: '*1/*1 Wildtype (100% Clearance)', clMult: 1.0 },
  { id: '*1/*2', label: '*1/*2 (-30% Clearance)', clMult: 0.70 },
  { id: '*1/*3', label: '*1/*3 (-47% Clearance)', clMult: 0.53 },
  { id: '*2/*2', label: '*2/*2 (-58% Clearance)', clMult: 0.42 },
  { id: '*2/*3', label: '*2/*3 (-72% Clearance)', clMult: 0.28 },
  { id: '*3/*3', label: '*3/*3 Ultra-Slow (-85% Clearance)', clMult: 0.15 }
];

export const VKORC1_GENOTYPES = [
  { id: 'G/G', label: 'G/G Low Sensitivity', ic50Mult: 1.35 },
  { id: 'G/A', label: 'G/A Intermediate Sensitivity', ic50Mult: 0.95 },
  { id: 'A/A', label: 'A/A High Sensitivity', ic50Mult: 0.55 }
];

export function simulateWarfarinRk4({
  doseMg = 5.0,
  cyp2c9ClMult = 1.0,
  vkorc1Ic50Mult = 0.95,
  vitKMcgDay = 90,
  days = 14
}) {
  const dt = 1.0;
  const totalSteps = days * 24;
  const kDeg = [
    Math.LN2 / 6.0,  // VII
    Math.LN2 / 8.0,  // Protein C
    Math.LN2 / 24.0, // IX
    Math.LN2 / 36.0, // X
    Math.LN2 / 60.0  // II
  ];

  const f = [1.0, 1.0, 1.0, 1.0, 1.0];
  const out = [];

  const cWarfSs = (doseMg / 5.0) / Math.max(0.12, cyp2c9ClMult);
  const ic50 = Math.max(0.25, vkorc1Ic50Mult);
  const vitKBoost = Math.min(3.5, Math.max(0.3, vitKMcgDay / 90.0));

  for (let step = 0; step <= totalSteps; step++) {
    const tHr = step * dt;
    if (step % 24 === 0) {
      const denom = Math.max(0.08, 0.35 * f[0] + 0.35 * f[3] + 0.30 * f[4]);
      const inr = 1.0 + 0.85 * (Math.pow(1.0 / denom, 1.15) - 1.0);
      out.push({
        day: tHr / 24,
        fVII: Number((f[0] * 100).toFixed(1)),
        proteinC: Number((f[1] * 100).toFixed(1)),
        fIX: Number((f[2] * 100).toFixed(1)),
        fX: Number((f[3] * 100).toFixed(1)),
        fII: Number((f[4] * 100).toFixed(1)),
        inr: Number(inr.toFixed(2)),
        hypercoagWindow: tHr <= 54 && f[1] < 0.42 && f[4] > 0.68
      });
    }

    const ramp = 1.0 - Math.exp(-tHr / 28.0);
    const cWarf = cWarfSs * ramp;
    const vkor = 1.0 / (1.0 + Math.pow(cWarf / ic50, 1.35));
    const kh2 = (vkor * vitKBoost) / (0.25 + vkor * vitKBoost);
    const synthDrive = kh2 / 0.80;

    for (let i = 0; i < 5; i++) {
      const k = kDeg[i];
      const y = f[i];
      const k1 = k * (synthDrive - y);
      const k2 = k * (synthDrive - (y + 0.5 * dt * k1));
      const k3 = k * (synthDrive - (y + 0.5 * dt * k2));
      const k4 = k * (synthDrive - (y + dt * k3));
      f[i] = Math.min(1.25, Math.max(0.05, y + (dt / 6.0) * (k1 + 2 * k2 + 2 * k3 + k4)));
    }
  }

  return out;
}

export function computeCockcroftGaultCrCl({ age, weightKg, scrMgDl, isFemale }) {
  const base = ((140 - age) * weightKg) / (72 * Math.max(0.4, scrMgDl));
  return Number((isFemale ? base * 0.85 : base).toFixed(1));
}

export function computePauseDoacHold({ drug, crCl, highBleedingRisk }) {
  if (drug === 'dabigatran' && crCl < 50) {
    return { holdHours: highBleedingRisk ? 96 : 48, resumeHours: highBleedingRisk ? 48 : 24 };
  }
  return {
    holdHours: highBleedingRisk ? 48 : 24,
    resumeHours: highBleedingRisk ? 48 : 24
  };
}
