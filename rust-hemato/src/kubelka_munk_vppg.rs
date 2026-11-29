/// Kubelka-Munk Remission Function F(R_lambda) = (1 - R_lambda)^2 / (2 * R_lambda)
/// Computes melanin-independent Hemoglobin (g/dL) from palpebral conjunctiva / nailbed ROI
pub fn kubelka_munk_remission(r_lambda: f64) -> f64 {
    let r = r_lambda.clamp(0.02, 0.98);
    ((1.0 - r) * (1.0 - r)) / (2.0 * r)
}

pub fn kubelka_munk_hb_g_dl(r_green: f64, r_red: f64, a_lab: f64, l_lab: f64) -> f64 {
    let f_g = kubelka_munk_remission(r_green);
    let f_r = kubelka_munk_remission(r_red).max(1e-5);
    let ei_km = (f_g / f_r).ln();
    let lab_ratio = a_lab / l_lab.max(10.0);
    let hb = 7.4 + 4.85 * ei_km + 6.2 * lab_ratio;
    hb.clamp(4.0, 21.5)
}

/// Venous Refill Time T90 = tau_refill * ln(10)
pub fn vppg_t90_from_tau(tau_refill: f64) -> f64 {
    tau_refill.max(0.5) * std::f64::consts::LN_10
}
