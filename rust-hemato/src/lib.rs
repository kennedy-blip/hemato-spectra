use wasm_bindgen::prelude::*;

pub mod coagulation_hepcidin_rk4;
pub mod kubelka_munk_vppg;

#[wasm_bindgen]
pub fn estimate_kubelka_munk_hb(r_green: f64, r_red: f64, a_lab: f64, l_lab: f64) -> f64 {
    kubelka_munk_vppg::kubelka_munk_hb_g_dl(r_green, r_red, a_lab, l_lab)
}

#[wasm_bindgen]
pub fn compute_vppg_t90_seconds(tau_refill: f64) -> f64 {
    kubelka_munk_vppg::vppg_t90_from_tau(tau_refill)
}

#[wasm_bindgen]
pub fn simulate_warfarin_inr_rk4_json(
    dose_mg: f64,
    cyp2c9_cl_mult: f64,
    vkorc1_ic50_mult: f64,
    vit_k_mcg_day: f64,
    days: usize,
) -> String {
    let traj = coagulation_hepcidin_rk4::simulate_warfarin_rk4(
        dose_mg,
        cyp2c9_cl_mult,
        vkorc1_ic50_mult,
        vit_k_mcg_day,
        days,
    );
    serde_json::to_string(&traj).unwrap_or_else(|_| "[]".to_string())
}

#[wasm_bindgen]
pub fn simulate_hepcidin_q48h_rk4_json(
    dose_mg_elemental: f64,
    regimen_hours: f64,
    vit_c_mg: f64,
    inflammation_il6: f64,
    total_hours: usize,
) -> String {
    let traj = coagulation_hepcidin_rk4::simulate_hepcidin_ferroportin_rk4(
        dose_mg_elemental,
        regimen_hours,
        vit_c_mg,
        inflammation_il6,
        total_hours,
    );
    serde_json::to_string(&traj).unwrap_or_else(|_| "[]".to_string())
}
