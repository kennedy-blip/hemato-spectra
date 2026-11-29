export const CONJUNCTIVAL_SPECIMENS = [
  {
    id: 'normocytic_baseline',
    label: 'Normocytic Euhydrated Baseline (Hb 14.6 g/dL, Hct 44%)',
    rGreen545: 0.255,
    rRed630: 0.685,
    aLab: 34.0,
    lLab: 54.0,
    hct: 44.0,
    rbc: 4.92,
    rdw: 12.6,
    reticPct: 1.1,
    sex: 'male'
  },
  {
    id: 'moderate_ida',
    label: 'Moderate Iron-Deficiency Anemia Pallor (Hb 9.2 g/dL, MCV 68 fL)',
    rGreen545: 0.435,
    rRed630: 0.665,
    aLab: 15.2,
    lLab: 68.5,
    hct: 29.2,
    rbc: 4.29,
    rdw: 17.8,
    reticPct: 0.8,
    sex: 'female'
  },
  {
    id: 'severe_microcytic',
    label: 'Severe Microcytic Anemia (Hb 6.8 g/dL — Transfusion Threshold)',
    rGreen545: 0.545,
    rRed630: 0.652,
    aLab: 8.4,
    lLab: 76.0,
    hct: 21.8,
    rbc: 3.45,
    rdw: 19.4,
    reticPct: 0.6,
    sex: 'female'
  },
  {
    id: 'beta_thal_minor',
    label: 'Beta-Thalassemia Minor Carrier (Hb 11.4 g/dL, MCV 63 fL, RBC 5.85 M/µL)',
    rGreen545: 0.342,
    rRed630: 0.672,
    aLab: 22.8,
    lLab: 61.2,
    hct: 36.9,
    rbc: 5.85,
    rdw: 13.4,
    reticPct: 1.5,
    sex: 'female'
  },
  {
    id: 'polycythemia_plethora',
    label: 'Secondary Polycythemia / Erythrocytosis Plethora (Hb 18.4 g/dL, Hct 55.2%)',
    rGreen545: 0.168,
    rRed630: 0.695,
    aLab: 44.5,
    lLab: 45.0,
    hct: 55.2,
    rbc: 6.22,
    rdw: 13.1,
    reticPct: 1.4,
    sex: 'male'
  }
];

export function kubelkaMunkRemission(rLambda) {
  const r = Math.min(0.98, Math.max(0.02, rLambda));
  return ((1 - r) * (1 - r)) / (2 * r);
}

export function estimateKubelkaMunkHb({ rGreen545, rRed630, aLab, lLab, alpha0 = 7.4, alpha1 = 4.85, alpha2 = 6.2 }) {
  const fG = kubelkaMunkRemission(rGreen545);
  const fR = Math.max(1e-5, kubelkaMunkRemission(rRed630));
  const eiKm = Math.log(fG / fR);
  const labRatio = aLab / Math.max(10, lLab);
  const hb = Math.min(21.5, Math.max(4.0, alpha0 + alpha1 * eiKm + alpha2 * labRatio));
  return {
    fGreen: Number(fG.toFixed(4)),
    fRed: Number(fR.toFixed(4)),
    eiKm: Number(eiKm.toFixed(4)),
    hbGdL: Number(hb.toFixed(2))
  };
}

export function classifyWhoAnemia(hbGdL, sex = 'female') {
  const normalCutoff = sex === 'male' ? 13.0 : sex === 'pregnancy' ? 11.0 : 12.0;
  if (hbGdL < 7.0) return { tier: 'CRITICAL (< 7.0 g/dL)', detail: 'Restrictive RBC Transfusion Evaluation Threshold', color: '#f43f5e' };
  if (hbGdL < 8.0) return { tier: 'SEVERE ANEMIA', detail: 'Urgent Hematology & Iron/Bone Marrow Workup', color: '#fb7185' };
  if (hbGdL < 11.0) return { tier: 'MODERATE ANEMIA', detail: 'Diagnostic Workup & Targeted Repletion', color: '#f59e0b' };
  if (hbGdL < normalCutoff) return { tier: 'MILD ANEMIA', detail: 'Monitor & Evaluate Etiology', color: '#eab308' };
  if (hbGdL > 16.5) return { tier: 'ERYTHROCYTOSIS', detail: 'Evaluate Secondary Polycythemia / Hct > 52%', color: '#a855f7' };
  return { tier: 'NORMAL HOMEOSTASIS', detail: `Above WHO ${sex} threshold (${normalCutoff} g/dL)`, color: '#10b981' };
}

export function computeCbcAndDiscriminants({ hbGdL, hctPct, rbcMillion, rdwPct, reticPct }) {
  const rbc = Math.max(0.5, rbcMillion);
  const hct = Math.max(5.0, hctPct);
  const hb = Math.max(2.0, hbGdL);

  const mcv = (hct * 10) / rbc;
  const mch = (hb * 10) / rbc;
  const mchc = (hb * 100) / hct;

  const mentzer = mcv / rbc;
  const greenKing = (mcv * mcv * rdwPct) / Math.max(1, 100 * hb);
  const srivastava = mch / rbc;
  const englandFraser = mcv - rbc - 5 * hb - 3.4;

  let tauMaturation = 1.0;
  if (hct < 20) tauMaturation = 2.5;
  else if (hct < 30) tauMaturation = 2.0;
  else if (hct < 40) tauMaturation = 1.5;

  const rpi = reticPct * (hct / 45.0) * (1.0 / tauMaturation);
  const arc = Math.round(reticPct * 0.01 * rbc * 1_000_000);

  let differential = 'Normocytic Profile';
  if (mcv < 80) {
    const thalVotes = (mentzer < 13 ? 1 : 0) + (greenKing < 65 ? 1 : 0) + (srivastava < 3.8 ? 1 : 0) + (englandFraser < 0 ? 1 : 0);
    differential = thalVotes >= 3
      ? 'Probable Beta-Thalassemia Trait (Avoid Unnecessary Iron Overload)'
      : 'Probable Iron Deficiency Anemia (IDA)';
  } else if (mcv > 100) {
    differential = 'Macrocytic Anemia (Evaluate B12, Folate, Liver, Reticulocytosis)';
  }

  return {
    mcv: Number(mcv.toFixed(1)),
    mch: Number(mch.toFixed(1)),
    mchc: Number(mchc.toFixed(1)),
    mentzer: Number(mentzer.toFixed(2)),
    greenKing: Number(greenKing.toFixed(1)),
    srivastava: Number(srivastava.toFixed(2)),
    englandFraser: Number(englandFraser.toFixed(1)),
    rpi: Number(rpi.toFixed(2)),
    arc,
    tauMaturation,
    differential,
    marrowResponse: rpi >= 2.0 ? 'Hyperproliferative (Hemolysis / Acute Blood Loss)' : 'Hypoproliferative (Marrow / Iron / EPO Deficit)'
  };
}
