<script setup>
import { ref, computed } from 'vue';
import {
  VENOUS_VPPG_PRESETS,
  simulateVppgWaveform,
  evaluateAbiCompressionSafety,
  computeAgeAdjustedDDimer
} from '../../engines/venousRefluxDvtEngine.js';
import { saveHematoRecord, STORES } from '../../db/indexedDbHematoVault.js';

const emit = defineEmits(['updateT90']);
const selectedPreset = ref(VENOUS_VPPG_PRESETS[0].id);
const tauRefill = ref(VENOUS_VPPG_PRESETS[0].tauRefill);
const abi = ref(VENOUS_VPPG_PRESETS[0].abi);
const ageYears = ref(62);
const wellsDvtScore = ref(1);
const yearsItems = ref(0);
const savedMsg = ref('');

function applyPreset(id) {
  selectedPreset.value = id;
  const p = VENOUS_VPPG_PRESETS.find((x) => x.id === id);
  if (!p) return;
  tauRefill.value = p.tauRefill;
  abi.value = p.abi;
  emit('updateT90', Number((p.tauRefill * Math.LN10).toFixed(1)));
}

const vppg = computed(() => simulateVppgWaveform(tauRefill.value));
const abiSafety = computed(() => evaluateAbiCompressionSafety(abi.value));
const ddimer = computed(() => computeAgeAdjustedDDimer(ageYears.value, yearsItems.value));

const polyline = computed(() =>
  vppg.value.points
    .map((p) => {
      const x = (p.t / 40) * 360;
      const y = 130 - (p.reflectancePct / 100) * 115;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ')
);

async function saveVenous() {
  const res = await saveHematoRecord(STORES.VENOUS_DVT, {
    t90Sec: vppg.value.t90,
    abi: abi.value,
    wellsDvtScore: wellsDvtScore.value,
    dDimerCutoff: ddimer.value.ageAdjustedCutoff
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
          <h2 style="font-size: 1.05rem; font-weight: 700;">Module 3: Calf-Pump Venous vPPG (T90), CEAP &amp; Wells DVT / Age-Adjusted D-Dimer</h2>
          <p style="font-size: 0.78rem; color: var(--text-muted);">10-Rep Seated Tiptoe Calf-Pump Photoplethysmography + ABI Compression Safety Gate</p>
        </div>
        <button class="hemato-btn hemato-btn-cyan" @click="saveVenous">{{ savedMsg || 'Save Venous Scan' }}</button>
      </div>

      <div style="display: flex; flex-wrap: wrap; gap: 0.45rem; margin-bottom: 0.9rem;">
        <button
          v-for="p in VENOUS_VPPG_PRESETS"
          :key="p.id"
          class="hemato-btn"
          :style="{ borderColor: selectedPreset === p.id ? '#06b6d4' : 'var(--border-subtle)', background: selectedPreset === p.id ? 'rgba(6,182,212,0.18)' : '' }"
          @click="applyPreset(p.id)"
        >
          {{ p.label.split('(')[0].trim() }}
        </button>
      </div>

      <div class="hemato-grid-2">
        <div class="hemato-refractive-card" style="display: flex; flex-direction: column; gap: 0.65rem;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-weight: 700; font-size: 0.9rem;">Venous Refill Time (T90 = &tau; &middot; ln 10)</span>
            <span class="metric-pill" :style="{ background: vppg.color + '28', color: vppg.color }">{{ vppg.t90 }} s</span>
          </div>
          <svg viewBox="0 0 360 140" style="width: 100%; height: 150px; background: rgba(0,0,0,0.28); border-radius: 10px;">
            <polyline :points="polyline" fill="none" :stroke="vppg.color" stroke-width="2.5" />
          </svg>
          <div style="font-size: 0.8rem; font-weight: 700;" :style="{ color: vppg.color }">{{ vppg.grade }}</div>
        </div>

        <div class="hemato-refractive-card" style="display: flex; flex-direction: column; gap: 0.65rem;">
          <div style="font-weight: 700; font-size: 0.9rem;">ABI Safety Gate, Wells DVT &amp; Age-Adjusted D-Dimer</div>
          <div class="hemato-grid-3">
            <label style="font-size: 0.74rem;">ABI (Ankle/Brachial)
              <input type="number" step="0.02" v-model.number="abi" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">Patient Age (yrs)
              <input type="number" v-model.number="ageYears" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">Wells DVT Score
              <input type="number" v-model.number="wellsDvtScore" class="hemato-input" />
            </label>
          </div>
          <div style="padding: 0.55rem 0.75rem; border-radius: 10px;" :style="{ background: abiSafety.color + '20', border: '1px solid ' + abiSafety.color }">
            <div style="font-weight: 700; font-size: 0.8rem;" :style="{ color: abiSafety.color }">{{ abiSafety.status }}</div>
            <div style="font-size: 0.74rem;">{{ abiSafety.rec }}</div>
          </div>
          <div style="font-size: 0.78rem;">
            <strong>Age-Adjusted D-Dimer Cutoff:</strong> {{ ddimer.ageAdjustedCutoff }} &micro;g/L FEU
            (YEARS 0-item: {{ ddimer.yearsCutoff }} &micro;g/L) •
            <strong>Wells DVT:</strong> {{ wellsDvtScore >= 2 ? 'DVT Likely (Ultrasound Indicated)' : 'DVT Unlikely (D-Dimer First)' }}
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
