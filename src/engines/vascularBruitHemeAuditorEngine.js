export const VASCULAR_ACOUSTIC_PRESETS = [
  { id: 'laminar_healthy', label: 'Healthy Laminar Femoral/Carotid Flow (Re = 950)', vPeakMs: 0.72, lumenMm: 5.0, peakFreqHz: 140, sdprDb: 2.1 },
  { id: 'patent_avf', label: 'Patent Dialysis AV-Fistula Continuous Machinery Thrill (120–450 Hz)', vPeakMs: 1.65, lumenMm: 6.2, peakFreqHz: 310, sdprDb: 3.4 },
  { id: 'stenotic_avf', label: 'Stenotic AV-Fistula High-Pitched Systolic Whistle (> 650 Hz — Thrombosis Warning!)', vPeakMs: 3.45, lumenMm: 2.4, peakFreqHz: 740, sdprDb: 14.8 },
  { id: 'carotid_stenosis', label: '65% Carotid/Femoral Arterial Stenosis Turbulent Bruit (Re = 2,850)', vPeakMs: 2.40, lumenMm: 4.1, peakFreqHz: 520, sdprDb: 11.2 },
  { id: 'venous_hum', label: 'Venous Hum Continuous Low-Pitch Roar', vPeakMs: 1.15, lumenMm: 7.5, peakFreqHz: 185, sdprDb: 1.6 }
];

export function computeVascularHemodynamics({ vPeakMs, lumenMm }) {
  const rho = 1060; // kg/m^3
  const eta = 0.0035; // Pa*s
  const dMeters = lumenMm / 1000;
  const reynolds = (rho * vPeakMs * dMeters) / eta;
  const deltaPMmHg = 4 * vPeakMs * vPeakMs;
  const womersley = (dMeters / 2) * Math.sqrt((2 * Math.PI * 1.2 * rho) / eta);

  let status = 'LAMINAR FLOW (Re < 2,000)';
  let color = '#10b981';
  if (reynolds >= 2300) {
    status = 'TURBULENT STENOTIC BRUIT (Re >= 2,300)';
    color = '#f43f5e';
  } else if (reynolds >= 1800) {
    status = 'TRANSITIONAL FLOW (Re 1,800–2,300)';
    color = '#f59e0b';
  }

  return {
    reynolds: Math.round(reynolds),
    deltaPMmHg: Number(deltaPMmHg.toFixed(1)),
    womersley: Number(womersley.toFixed(2)),
    status,
    color
  };
}

export function computeWbcAncNlr({ wbcPerUl, segsPct, bandsPct, lymphPct, plateletsK }) {
  const anc = Math.round(wbcPerUl * ((segsPct + bandsPct) / 100));
  const alc = Math.max(1, Math.round(wbcPerUl * (lymphPct / 100)));
  const nlr = Number((anc / alc).toFixed(2));
  const plr = Number(((plateletsK * 1000) / alc).toFixed(1));

  let ancStatus = 'NORMAL NEUTROPHIL RESERVE';
  let color = '#10b981';
  if (anc < 500) {
    ancStatus = 'SEVERE FEBRILE NEUTROPENIA RISK (< 500/µL — Oncology Emergency)';
    color = '#f43f5e';
  } else if (anc < 1000) {
    ancStatus = 'MODERATE NEUTROPENIA (500–999/µL)';
    color = '#fb7185';
  } else if (anc < 1500) {
    ancStatus = 'MILD NEUTROPENIA (1,000–1,499/µL)';
    color = '#f59e0b';
  }

  return { anc, alc, nlr, plr, ancStatus, color };
}

export const HEME_QUOTE_BENCHMARKS = [
  { code: 'J1439', name: 'IV Iron Infusion: Ferric Carboxymaltose (Injectafer) + CPT 96365', defaultBilled: 4850, medicareAsp: 1120, alt: 'Iron Sucrose (Venofer J1756) or Ferric Derisomaltose (J1437) at freestanding infusion center' },
  { code: '93970', name: 'Bilateral Lower-Extremity Venous Duplex Ultrasound (CPT 93970)', defaultBilled: 1680, medicareAsp: 245, alt: 'Independent Vascular Lab Bilateral Venous Duplex (CPT 93970)' },
  { code: '36475', name: 'Endovenous Radiofrequency / Laser Saphenous Ablation (CPT 36475)', defaultBilled: 5900, medicareAsp: 1480, alt: 'Conservative Compression + Single-Segment RFA Only if T90 < 15s & CEAP >= C2' },
  { code: '81241', name: 'Comprehensive Thrombophilia Genetic Panel (FVL 81241 + PT G20210A 81240)', defaultBilled: 2150, medicareAsp: 310, alt: 'Targeted Thrombophilia Panel (Only if unprovoked/familial criteria met)' },
  { code: '99195', name: 'Therapeutic Phlebotomy (Polycythemia / Hemochromatosis, CPT 99195)', defaultBilled: 640, medicareAsp: 135, alt: 'Red Cross / Community Blood Center Therapeutic Donation ($0.00)' },
  { code: '38222', name: 'Bone Marrow Aspirate & Biopsy + Flow Cytometry (CPT 38222 + 88184)', defaultBilled: 6800, medicareAsp: 1650, alt: 'Outpatient Hematology Suite Bone Marrow Biopsy + Flow Cytometry' }
];
