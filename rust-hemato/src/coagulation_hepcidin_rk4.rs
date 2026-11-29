use serde::Serialize;

#[derive(Serialize, Clone, Debug)]
pub struct CoagDayPoint {
    pub day: f64,
    pub f_vii: f64,
    pub protein_c: f64,
    pub f_ix: f64,
    pub f_x: f64,
    pub f_ii: f64,
    pub inr: f64,
    pub hypercoag_window: bool,
}

#[derive(Serialize, Clone, Debug)]
pub struct HepcidinPoint {
    pub hour: f64,
    pub hepcidin_nm: f64,
    pub ferroportin_pct: f64,
    pub fractional_absorption_pct: f64,
}

/// 4th-Order Runge-Kutta (RK4) solver for Vitamin K Epoxide Cycle (VKORC1)
/// and Clotting Factors VII (t1/2=6h), Protein C (8h), IX (24h), X (36h), II (60h).
pub fn simulate_warfarin_rk4(
    dose_mg: f64,
    cyp2c9_cl_mult: f64,
    vkorc1_ic50_mult: f64,
    vit_k_mcg_day: f64,
    days: usize,
) -> Vec<CoagDayPoint> {
    let dt_hours = 1.0;
    let total_steps = days * 24;

    let k_deg = [
        0.693147 / 6.0,  // Factor VII
        0.693147 / 8.0,  // Protein C
        0.693147 / 24.0, // Factor IX
        0.693147 / 36.0, // Factor X
        0.693147 / 60.0, // Factor II
    ];

    let mut f = [1.0_f64; 5]; // [VII, ProtC, IX, X, II]
    let mut out = Vec::with_capacity(days + 1);

    // Steady-state S-warfarin concentration proxy modulated by CYP2C9 clearance
    let c_warf_ss = (dose_mg / 5.0) / cyp2c9_cl_mult.max(0.12);
    let ic50 = 1.0 * vkorc1_ic50_mult.max(0.25);
    let vit_k_boost = (vit_k_mcg_day / 90.0).clamp(0.3, 3.5);

    for step in 0..=total_steps {
        let t_hr = step as f64 * dt_hours;
        if step % 24 == 0 {
            let denom = (0.35 * f[0] + 0.35 * f[3] + 0.30 * f[4]).max(0.08);
            let inr = 1.0 + 0.85 * ((1.0 / denom).powf(1.15) - 1.0);
            let hypercoag_window = t_hr <= 54.0 && f[1] < 0.42 && f[4] > 0.68;
            out.push(CoagDayPoint {
                day: t_hr / 24.0,
                f_vii: (f[0] * 100.0).round() / 100.0,
                protein_c: (f[1] * 100.0).round() / 100.0,
                f_ix: (f[2] * 100.0).round() / 100.0,
                f_x: (f[3] * 100.0).round() / 100.0,
                f_ii: (f[4] * 100.0).round() / 100.0,
                inr: (inr * 100.0).round() / 100.0,
                hypercoag_window,
            });
        }

        let ramp = 1.0 - (-t_hr / 28.0).exp();
        let c_warf = c_warf_ss * ramp;
        let vkor_activity = 1.0 / (1.0 + (c_warf / ic50).powf(1.35));
        let kh2_active = (vkor_activity * vit_k_boost) / (0.25 + vkor_activity * vit_k_boost);
        let synth_drive = kh2_active / 0.80;

        for i in 0..5 {
            let k = k_deg[i];
            let y = f[i];
            let k1 = k * (synth_drive - y);
            let k2 = k * (synth_drive - (y + 0.5 * dt_hours * k1));
            let k3 = k * (synth_drive - (y + 0.5 * dt_hours * k2));
            let k4 = k * (synth_drive - (y + dt_hours * k3));
            f[i] = (y + (dt_hours / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4)).clamp(0.05, 1.25);
        }
    }

    out
}

/// Stoffel-Moretti Hepcidin-Ferroportin (FPN1) Coupled ODE Solver (0-120h)
pub fn simulate_hepcidin_ferroportin_rk4(
    dose_mg_elemental: f64,
    regimen_hours: f64,
    vit_c_mg: f64,
    inflammation_il6: f64,
    total_hours: usize,
) -> Vec<HepcidinPoint> {
    let dt = 1.0_f64;
    let mut h = 2.2 + inflammation_il6 * 4.5; // Hepcidin-25 (nM)
    let mut fpn = 1.0_f64; // Normalized Ferroportin (0..1)
    let mut out = Vec::with_capacity(total_hours + 1);

    let k_syn_basal = 0.28;
    let k_deg_h = 0.11;
    let k_prod_fpn = 0.14;
    let k_endo_0 = 0.04;
    let k_hep = 0.22;
    let k_h2 = 36.0; // KH^2 (KH = 6.0 nM)
    let vit_c_mult = 1.0 + (vit_c_mg / 250.0).min(1.0) * 0.65;

    for hr in 0..=total_hours {
        let t = hr as f64;
        let is_dose = (t % regimen_hours).abs() < 0.5;
        let fe_luminal = if is_dose { (dose_mg_elemental / 65.0).min(2.5) } else { 0.0 };

        let frac_abs = (24.0 * fpn * vit_c_mult / (1.0 + 0.06 * h)).clamp(2.5, 42.0);
        out.push(HepcidinPoint {
            hour: t,
            hepcidin_nm: (h * 100.0).round() / 100.0,
            ferroportin_pct: (fpn * 1000.0).round() / 10.0,
            fractional_absorption_pct: (frac_abs * 10.0).round() / 10.0,
        });

        let dh = |hh: f64| -> f64 {
            k_syn_basal + 1.85 * fe_luminal + 0.48 * inflammation_il6 - k_deg_h * hh
        };
        let dfpn = |ff: f64, hh: f64| -> f64 {
            let h2 = hh * hh;
            k_prod_fpn - (k_endo_0 + k_hep * (h2 / (k_h2 + h2))) * ff
        };

        let kh1 = dh(h);
        let kf1 = dfpn(fpn, h);
        let kh2 = dh(h + 0.5 * dt * kh1);
        let kf2 = dfpn(fpn + 0.5 * dt * kf1, h + 0.5 * dt * kh1);
        let kh3 = dh(h + 0.5 * dt * kh2);
        let kf3 = dfpn(fpn + 0.5 * dt * kf2, h + 0.5 * dt * kh2);
        let kh4 = dh(h + dt * kh3);
        let kf4 = dfpn(fpn + dt * kf3, h + dt * kh3);

        h = (h + (dt / 6.0) * (kh1 + 2.0 * kh2 + 2.0 * kh3 + kh4)).max(0.8);
        fpn = (fpn + (dt / 6.0) * (kf1 + 2.0 * kf2 + 2.0 * kf3 + kf4)).clamp(0.08, 1.0);
    }

    out
}
