export const ORAL_IRON_FORMULATIONS = [
  { id: 'ferrous_sulfate', name: 'Ferrous Sulfate 325 mg', elementalPct: 0.20, tabletMg: 65 },
  { id: 'ferrous_gluconate', name: 'Ferrous Gluconate 324 mg', elementalPct: 0.12, tabletMg: 38 },
  { id: 'ferrous_fumarate', name: 'Ferrous Fumarate 324 mg', elementalPct: 0.33, tabletMg: 106 },
  { id: 'iron_bisglycinate', name: 'Ferrous Bisglycinate 25 mg', elementalPct: 1.0, tabletMg: 25 }
];

export const IV_IRON_FORMULATIONS = [
  { id: 'venofer', name: 'Iron Sucrose (Venofer, J1756)', dosePerSessionMg: 200, maxSessions: 5, hypophosphatemiaRisk: 'Low' },
  { id: 'infed', name: 'Low-MW Iron Dextran (INFeD, J1750)', dosePerSessionMg: 1000, maxSessions: 1, hypophosphatemiaRisk: 'Low (Test Dose)' },
  { id: 'monoferric', name: 'Ferric Derisomaltose (Monoferric, J1437)', dosePerSessionMg: 1000, maxSessions: 1, hypophosphatemiaRisk: 'Low' },
  { id: 'injectafer', name: 'Ferric Carboxymaltose (Injectafer, J1439)', dosePerSessionMg: 750, maxSessions: 2, hypophosphatemiaRisk: 'HIGH (FGF23 Hypophosphatemia Warning!)' },
  { id: 'feraheme', name: 'Ferumoxytol (Feraheme, Q0138)', dosePerSessionMg: 510, maxSessions: 2, hypophosphatemiaRisk: 'Low' }
];

export function simulateHepcidinRegimen({
  doseMgElemental = 65,
  regimenHours = 48,
  vitCMg = 250,
  inhibitor = 'none',
  inflammationIL6 = 0.0,
  totalHours = 120
}) {
  const dt = 1.0;
  let h = 2.2 + inflammationIL6 * 4.5;
  let fpn = 1.0;
  const points = [];

  const kSynBasal = 0.28;
  const kDegH = 0.11;
  const kProdFpn = 0.14;
  const kEndo0 = 0.04;
  const kHep = 0.22;
  const kH2 = 36.0;

  let enhancerMult = 1.0 + Math.min(1.0, vitCMg / 250) * 0.65;
  if (inhibitor === 'tea_coffee') enhancerMult *= 0.38;
  else if (inhibitor === 'calcium') enhancerMult *= 0.52;
  else if (inhibitor === 'phytate') enhancerMult *= 0.58;
  else if (inhibitor === 'ppi') enhancerMult *= 0.50;

  let cumulativeAbsorbedMg = 0;

  for (let hr = 0; hr <= totalHours; hr++) {
    const isDose = hr % regimenHours === 0;
    const feLuminal = isDose ? Math.min(2.5, doseMgElemental / 65.0) : 0.0;
    const fracAbs = Math.min(44.0, Math.max(2.5, (24.0 * fpn * enhancerMult) / (1.0 + 0.06 * h)));

    if (isDose) {
      cumulativeAbsorbedMg += doseMgElemental * (fracAbs / 100);
    }

    points.push({
      hour: hr,
      hepcidinNm: Number(h.toFixed(2)),
      ferroportinPct: Number((fpn * 100).toFixed(1)),
      fractionalAbsPct: Number(fracAbs.toFixed(1)),
      isDose
    });

    const dh = (hh) => kSynBasal + 1.85 * feLuminal + 0.48 * inflammationIL6 - kDegH * hh;
    const dfpn = (ff, hh) => {
      const h2 = hh * hh;
      return kProdFpn - (kEndo0 + kHep * (h2 / (kH2 + h2))) * ff;
    };

    const kh1 = dh(h);
    const kf1 = dfpn(fpn, h);
    const kh2 = dh(h + 0.5 * dt * kh1);
    const kf2 = dfpn(fpn + 0.5 * dt * kf1, h + 0.5 * dt * kh1);
    const kh3 = dh(h + 0.5 * dt * kh2);
    const kf3 = dfpn(fpn + 0.5 * dt * kf2, h + 0.5 * dt * kh2);
    const kh4 = dh(h + dt * kh3);
    const kf4 = dfpn(fpn + dt * kf3, h + dt * kh3);

    h = Math.max(0.8, h + (dt / 6) * (kh1 + 2 * kh2 + 2 * kh3 + kh4));
    fpn = Math.min(1.0, Math.max(0.08, fpn + (dt / 6) * (kf1 + 2 * kf2 + 2 * kf3 + kf4)));
  }

  return {
    points,
    cumulativeAbsorbedMg: Number(cumulativeAbsorbedMg.toFixed(1)),
    meanFractionalAbsPct: Number(
      (points.reduce((acc, p) => acc + p.fractionalAbsPct, 0) / points.length).toFixed(1)
    )
  };
}

export function computeGanzoniIronDeficit({ weightKg, hbTarget, hbActual }) {
  const depot = weightKg >= 35 ? 500 : 15 * weightKg;
  const deficit = Math.max(0, weightKg * (hbTarget - hbActual) * 2.4 + depot);
  return {
    totalDeficitMg: Math.round(deficit),
    depotMg: Math.round(depot),
    hbDeficitMg: Math.round(Math.max(0, weightKg * (hbTarget - hbActual) * 2.4))
  };
}
