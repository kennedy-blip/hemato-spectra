<script setup>
import { ref, computed, watch } from 'vue';
import {
  CYP2C9_GENOTYPES,
  VKORC1_GENOTYPES,
  simulateWarfarinRk4,
  computeCockcroftGaultCrCl,
  computePauseDoacHold
} from '../../engines/coagulationInrDoacEngine.js';
import { saveHematoRecord, STORES } from '../../db/indexedDbHematoVault.js';

const emit = defineEmits(['updateInr']);
const doseMg = ref(5.0);
const cyp2c9Id = ref('*1/*1');
const vkorc1Id = ref('G/A');
const vitKMcgDay = ref(90);

const doacDrug = ref('apixaban');
const age = ref(72);
const weightKg = ref(70);
const scrMgDl = ref(1.1);
const isFemale = ref(false);
const highBleedingRisk = ref(false);
const savedMsg = ref('');

const cypMult = computed(() => CYP2C9_GENOTYPES.find((g) => g.id === cyp2c9Id.value)?.clMult ?? 1.0);
const vkorMult = computed(() => VKORC1_GENOTYPES.find((g) => g.id === vkorc1Id.value)?.ic50Mult ?? 0.95);

const rk4Traj = computed(() =>
  simulateWarfarinRk4({
    doseMg: doseMg.value,
    cyp2c9ClMult: cypMult.value,
    vkorc1Ic50Mult: vkorMult.value,
    vitKMcgDay: vitKMcgDay.value,
    days: 14
  })
);

const steadyInr = computed(() => rk4Traj.value[rk4Traj.value.length - 1]?.inr ?? 1.0);
watch(steadyInr, (v) => emit('updateInr', v), { immediate: true });

const crCl = computed(() =>
  computeCockcroftGaultCrCl({
    age: age.value,
    weightKg: weightKg.value,
    scrMgDl: scrMgDl.value,
    isFemale: isFemale.value
  })
);

const pauseHold = computed(() =>
  computePauseDoacHold({
    drug: doacDrug.value,
    crCl: crCl.value,
    highBleedingRisk: highBleedingRisk.value
  })
);

function buildLine(key, maxVal) {
  return rk4Traj.value
    .map((p) => {
      const x = (p.day / 14) * 360;
      const y = 130 - (Math.min(maxVal, p[key]) / maxVal) * 115;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

async function saveCoag() {
  const res = await saveHematoRecord(STORES.COAGULATION_PK, {
    doseMg: doseMg.value,
    cyp2c9: cyp2c9Id.value,
    vkorc1: vkorc1Id.value,
    day14Inr: steadyInr.value,
    crCl: crCl.value
  });
  savedMsg.value = res.ok ? 'Saved to Vault' : 'Error';
  setTimeout(() => (savedMsg.value = ''), 2500);
}
</script>

<template>
  <section style="display: flex; flex-direction: column; gap: 1rem;">
    <div class="hemato-glass-deck" style="padding: 1rem;">
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 0.85rem;">
        <div>
          <h2 style="font-size: 1.05rem; font-weight: 700;">Module 4: CYP2C9 / VKORC1 Warfarin INR RK4 &amp; DOAC PAUSE Peri-Operative Lab</h2>
          <p style="font-size: 0.78rem; color: var(--text-muted);">4th-Order Runge-Kutta Clotting Factor (II, VII, IX, X, Protein C) Solver &amp; Cockcroft-Gault DOAC Hold</p>
        </div>
        <button class="hemato-btn hemato-btn-cyan" @click="saveCoag">{{ savedMsg || 'Save Coag Log' }}</button>
      </div>

      <div class="hemato-grid-2">
        <div class="hemato-refractive-card" style="display: flex; flex-direction: column; gap: 0.65rem;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-weight: 700; font-size: 0.9rem;">14-Day Warfarin INR &amp; Protein C Window</span>
            <span class="metric-pill" style="background: rgba(244,63,94,0.2); color: #fda4af;">Day 14 INR: {{ steadyInr }}</span>
          </div>
          <div class="hemato-grid-3">
            <label style="font-size: 0.74rem;">Dose (mg/day)
              <input type="number" step="0.5" v-model.number="doseMg" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">CYP2C9
              <select v-model="cyp2c9Id" class="hemato-select">
                <option v-for="g in CYP2C9_GENOTYPES" :key="g.id" :value="g.id">{{ g.label }}</option>
              </select>
            </label>
            <label style="font-size: 0.74rem;">VKORC1 -1639
              <select v-model="vkorc1Id" class="hemato-select">
                <option v-for="g in VKORC1_GENOTYPES" :key="g.id" :value="g.id">{{ g.label }}</option>
              </select>
            </label>
          </div>
          <svg viewBox="0 0 360 140" style="width: 100%; height: 150px; background: rgba(0,0,0,0.28); border-radius: 10px;">
            <polyline :points="buildLine('inr', 6.0)" fill="none" stroke="#f43f5e" stroke-width="2.5" />
            <polyline :points="buildLine('proteinC', 110)" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3" />
            <polyline :points="buildLine('fII', 110)" fill="none" stroke="#06b6d4" stroke-width="2" />
          </svg>
          <div style="font-size: 0.74rem; color: var(--text-muted);">
            Red: INR • Amber Dashed: Protein C (t1/2=8h) • Cyan: Factor II (t1/2=60h)
          </div>
        </div>

        <div class="hemato-refractive-card" style="display: flex; flex-direction: column; gap: 0.65rem;">
          <div style="font-weight: 700; font-size: 0.9rem;">DOAC PAUSE Peri-Operative Hold &amp; Cockcroft-Gault CrCl</div>
          <div class="hemato-grid-3">
            <label style="font-size: 0.74rem;">DOAC Agent
              <select v-model="doacDrug" class="hemato-select">
                <option value="apixaban">Apixaban (Eliquis)</option>
                <option value="rivaroxaban">Rivaroxaban (Xarelto)</option>
                <option value="dabigatran">Dabigatran (Pradaxa)</option>
              </select>
            </label>
            <label style="font-size: 0.74rem;">Age (yrs)
              <input type="number" v-model.number="age" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">SCr (mg/dL)
              <input type="number" step="0.1" v-model.number="scrMgDl" class="hemato-input" />
            </label>
          </div>
          <label style="font-size: 0.78rem; display: flex; align-items: center; gap: 0.5rem;">
            <input type="checkbox" v-model="highBleedingRisk" /> High Bleeding Risk / Neuraxial Surgery
          </label>
          <div style="padding: 0.65rem; border-radius: 10px; background: rgba(6,182,212,0.14); border: 1px solid rgba(6,182,212,0.35); font-size: 0.82rem;">
            <div><strong>Cockcroft-Gault CrCl:</strong> {{ crCl }} mL/min</div>
            <div><strong>Pre-Op Hold:</strong> {{ pauseHold.holdHours }} hours before surgery</div>
            <div><strong>Post-Op Resume:</strong> {{ pauseHold.resumeHours }} hours after hemostasis</div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
