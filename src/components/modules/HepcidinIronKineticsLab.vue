<script setup>
import { ref, computed } from 'vue';
import {
  ORAL_IRON_FORMULATIONS,
  IV_IRON_FORMULATIONS,
  simulateHepcidinRegimen,
  computeGanzoniIronDeficit
} from '../../engines/hepcidinIronKineticsEngine.js';
import { saveHematoRecord, STORES } from '../../db/indexedDbHematoVault.js';

const doseMg = ref(65);
const vitCMg = ref(250);
const inhibitor = ref('none');
const inflammationIL6 = ref(0.0);
const weightKg = ref(68);
const hbActual = ref(9.4);
const hbTarget = ref(13.5);
const savedMsg = ref('');

const simQ48h = computed(() =>
  simulateHepcidinRegimen({
    doseMgElemental: doseMg.value,
    regimenHours: 48,
    vitCMg: vitCMg.value,
    inhibitor: inhibitor.value,
    inflammationIL6: inflammationIL6.value
  })
);

const simQd = computed(() =>
  simulateHepcidinRegimen({
    doseMgElemental: doseMg.value,
    regimenHours: 24,
    vitCMg: vitCMg.value,
    inhibitor: inhibitor.value,
    inflammationIL6: inflammationIL6.value
  })
);

const simBid = computed(() =>
  simulateHepcidinRegimen({
    doseMgElemental: doseMg.value,
    regimenHours: 12,
    vitCMg: vitCMg.value,
    inhibitor: inhibitor.value,
    inflammationIL6: inflammationIL6.value
  })
);

const ganzoni = computed(() =>
  computeGanzoniIronDeficit({
    weightKg: weightKg.value,
    hbTarget: hbTarget.value,
    hbActual: hbActual.value
  })
);

function buildPolyline(points, key, maxVal) {
  return points
    .filter((_, idx) => idx % 2 === 0)
    .map((p) => {
      const x = (p.hour / 120) * 360;
      const y = 130 - (Math.min(maxVal, p[key]) / maxVal) * 115;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

async function savePlan() {
  const res = await saveHematoRecord(STORES.IRON_HEPCIDIN, {
    ganzoniDeficitMg: ganzoni.value.totalDeficitMg,
    q48hAbsorbedMg: simQ48h.value.cumulativeAbsorbedMg,
    qdAbsorbedMg: simQd.value.cumulativeAbsorbedMg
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
          <h2 style="font-size: 1.05rem; font-weight: 700;">Module 2: Hepcidin-Ferroportin Iron Kinetics (Q48H vs. QD/BID) &amp; Ganzoni Deficit</h2>
          <p style="font-size: 0.78rem; color: var(--text-muted);">Stoffel-Moretti coupled ODE demonstrating why Alternate-Day Morning (Q48H) + Vitamin C maximizes FPN1 absorption</p>
        </div>
        <button class="hemato-btn hemato-btn-cyan" @click="savePlan">{{ savedMsg || 'Save Iron Plan' }}</button>
      </div>

      <div class="hemato-grid-2">
        <div class="hemato-refractive-card" style="display: flex; flex-direction: column; gap: 0.7rem;">
          <div style="font-weight: 700; font-size: 0.9rem;">5-Day (120h) Hepcidin-25 &amp; Ferroportin ODE</div>
          <div class="hemato-grid-3">
            <label style="font-size: 0.74rem;">Elemental Fe (mg)
              <input type="number" v-model.number="doseMg" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">Vitamin C (mg)
              <input type="number" v-model.number="vitCMg" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">Dietary Inhibitor
              <select v-model="inhibitor" class="hemato-select">
                <option value="none">None (Water)</option>
                <option value="tea_coffee">Tea / Coffee Tannins (-62%)</option>
                <option value="calcium">Calcium &gt;300mg (-48%)</option>
                <option value="phytate">Phytates / Bran (-42%)</option>
                <option value="ppi">PPI / H2RA (-50%)</option>
              </select>
            </label>
          </div>

          <svg viewBox="0 0 360 140" style="width: 100%; height: 150px; background: rgba(0,0,0,0.28); border-radius: 10px;">
            <polyline :points="buildPolyline(simQ48h.points, 'fractionalAbsPct', 45)" fill="none" stroke="#10b981" stroke-width="2.5" />
            <polyline :points="buildPolyline(simQd.points, 'fractionalAbsPct', 45)" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3" />
            <polyline :points="buildPolyline(simBid.points, 'fractionalAbsPct', 45)" fill="none" stroke="#f43f5e" stroke-width="2" stroke-dasharray="2 2" />
          </svg>

          <div class="hemato-grid-3" style="font-size: 0.76rem;">
            <div>
              <span style="color: #10b981; font-weight: 700;">Q48H Alternate-Day:</span><br />
              {{ simQ48h.meanFractionalAbsPct }}% mean abs ({{ simQ48h.cumulativeAbsorbedMg }} mg)
            </div>
            <div>
              <span style="color: #f59e0b; font-weight: 700;">QD Once-Daily:</span><br />
              {{ simQd.meanFractionalAbsPct }}% mean abs ({{ simQd.cumulativeAbsorbedMg }} mg)
            </div>
            <div>
              <span style="color: #f43f5e; font-weight: 700;">BID Twice-Daily:</span><br />
              {{ simBid.meanFractionalAbsPct }}% mean abs (Hepcidin Block)
            </div>
          </div>
        </div>

        <div class="hemato-refractive-card" style="display: flex; flex-direction: column; gap: 0.7rem;">
          <div style="font-weight: 700; font-size: 0.9rem;">Ganzoni Total Body Iron Deficit &amp; IV Iron Architect</div>
          <div class="hemato-grid-3">
            <label style="font-size: 0.74rem;">Weight (kg)
              <input type="number" v-model.number="weightKg" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">Actual Hb (g/dL)
              <input type="number" step="0.1" v-model.number="hbActual" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">Target Hb (g/dL)
              <input type="number" step="0.1" v-model.number="hbTarget" class="hemato-input" />
            </label>
          </div>

          <div style="padding: 0.65rem; border-radius: 10px; background: rgba(16,185,129,0.14); border: 1px solid rgba(16,185,129,0.35);">
            <div style="font-size: 0.72rem; color: var(--text-muted);">Total Body Iron Deficit (Ganzoni)</div>
            <div style="font-size: 1.4rem; font-weight: 800; color: #34d399;">{{ ganzoni.totalDeficitMg }} mg Elemental Fe</div>
            <div style="font-size: 0.72rem;">Hb Deficit: {{ ganzoni.hbDeficitMg }} mg + Iron Stores Depot: {{ ganzoni.depotMg }} mg</div>
          </div>

          <div style="font-size: 0.74rem; display: flex; flex-direction: column; gap: 0.35rem;">
            <div v-for="iv in IV_IRON_FORMULATIONS" :key="iv.id" style="display: flex; justify-content: space-between; border-bottom: 1px solid var(--border-subtle); padding-bottom: 0.25rem;">
              <span>{{ iv.name }}</span>
              <span :style="{ color: iv.hypophosphatemiaRisk.includes('HIGH') ? '#f43f5e' : '#94a3b8' }">
                {{ Math.ceil(ganzoni.totalDeficitMg / iv.dosePerSessionMg) }}x {{ iv.dosePerSessionMg }}mg
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
