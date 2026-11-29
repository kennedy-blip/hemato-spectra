export const VENOUS_VPPG_PRESETS = [
  { id: 'competent', label: 'Competent Venous Valves Baseline (T90 = 34.2 s)', tauRefill: 14.85, ceap: 'C0', abi: 1.08, ankleMobilityPct: 95 },
  { id: 'mild_gsv', label: 'Mild Superficial Great Saphenous Reflux (T90 = 19.5 s, CEAP C2)', tauRefill: 8.47, ceap: 'C2', abi: 1.02, ankleMobilityPct: 88 },
  { id: 'moderate_cvi', label: 'Moderate Chronic Venous Insufficiency + Edema (T90 = 12.1 s, CEAP C3-C4)', tauRefill: 5.25, ceap: 'C3-C4', abi: 0.94, ankleMobilityPct: 76 },
  { id: 'severe_reflux', label: 'Severe Deep/Perforator Valvular Incompetence (T90 = 6.4 s, CEAP C5-C6)', tauRefill: 2.78, ceap: 'C5-C6', abi: 0.85, ankleMobilityPct: 62 },
  { id: 'poor_pump', label: 'Poor Calf-Pump Ejection Fraction (< 35% Ankle Mobility Restriction)', tauRefill: 4.10, ceap: 'C3', abi: 0.72, ankleMobilityPct: 32 }
];

export function simulateVppgWaveform(tauRefill, durationSec = 40) {
  const t90 = tauRefill * Math.LN10;
  const points = [];
  for (let t = 0; t <= durationSec; t += 0.5) {
    let val = 0;
    if (t < 10) {
      // 10 seated tiptoe dorsiflexions (calf-pump ejection)
      const pumpProgress = t / 10;
      const oscillation = Math.sin(t * Math.PI * 2.0) * 6;
      val = 100 - 78 * pumpProgress + oscillation;
    } else {
      // Post-exercise quiet sitting exponential venous refill
      const dt = t - 10;
      val = 100 - 78 * Math.exp(-dt / Math.max(0.5, tauRefill));
    }
    points.push({ t, reflectancePct: Number(Math.min(100, Math.max(5, val)).toFixed(1)) });
  }

  let grade = 'NORMAL VALVE COMPETENCE (> 25 s)';
  let color = '#10b981';
  if (t90 < 10) {
    grade = 'SEVERE RETROGRADE VALVULAR REFLUX (< 10 s)';
    color = '#f43f5e';
  } else if (t90 < 18) {
    grade = 'MODERATE VENOUS INCOMPETENCE (10–18 s)';
    color = '#f59e0b';
  } else if (t90 <= 25) {
    grade = 'MILD VENOUS REFLUX (18–25 s)';
    color = '#eab308';
  }

  return { t90: Number(t90.toFixed(1)), grade, color, points };
}

export function evaluateAbiCompressionSafety(abi) {
  if (abi >= 0.90) {
    return { status: 'SAFE FOR FULL COMPRESSION', rec: '20–30 mmHg or 30–40 mmHg Graduated Compression', color: '#10b981' };
  }
  if (abi >= 0.60) {
    return { status: 'MODIFIED REDUCED COMPRESSION ONLY', rec: 'Max 15–20 mmHg under Vascular Supervision', color: '#f59e0b' };
  }
  return { status: 'CRITICAL LIMB ISCHEMIA (ABI < 0.60)', rec: 'COMPRESSION STRICTLY CONTRAINDICATED!', color: '#f43f5e' };
}

export function computeAgeAdjustedDDimer(ageYears, yearsItems = 0) {
  const standard = ageYears <= 50 ? 500 : Math.round(ageYears * 10);
  const yearsCutoff = yearsItems === 0 ? 1000 : 500;
  return { ageAdjustedCutoff: standard, yearsCutoff };
}
