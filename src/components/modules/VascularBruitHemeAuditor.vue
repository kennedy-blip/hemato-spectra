<script setup>
import { ref, computed } from 'vue';
import {
  VASCULAR_ACOUSTIC_PRESETS,
  computeVascularHemodynamics,
  computeWbcAncNlr,
  HEME_QUOTE_BENCHMARKS
} from '../../engines/vascularBruitHemeAuditorEngine.js';

const selectedPreset = ref(VASCULAR_ACOUSTIC_PRESETS[0].id);
const vPeakMs = ref(VASCULAR_ACOUSTIC_PRESETS[0].vPeakMs);
const lumenMm = ref(VASCULAR_ACOUSTIC_PRESETS[0].lumenMm);

const wbcPerUl = ref(6400);
const segsPct = ref(58);
const bandsPct = ref(2);
const lymphPct = ref(30);
const plateletsK = ref(245);

const selectedQuoteCode = ref(HEME_QUOTE_BENCHMARKS[0].code);
const billedUsd = ref(HEME_QUOTE_BENCHMARKS[0].defaultBilled);

function applyPreset(id) {
  selectedPreset.value = id;
  const p = VASCULAR_ACOUSTIC_PRESETS.find((x) => x.id === id);
  if (!p) return;
  vPeakMs.value = p.vPeakMs;
  lumenMm.value = p.lumenMm;
}

function selectQuote(code) {
  selectedQuoteCode.value = code;
  const q = HEME_QUOTE_BENCHMARKS.find((x) => x.code === code);
  if (q) billedUsd.value = q.defaultBilled;
}

const hemo = computed(() => computeVascularHemodynamics({ vPeakMs: vPeakMs.value, lumenMm: lumenMm.value }));
const ancData = computed(() =>
  computeWbcAncNlr({
    wbcPerUl: wbcPerUl.value,
    segsPct: segsPct.value,
    bandsPct: bandsPct.value,
    lymphPct: lymphPct.value,
    plateletsK: plateletsK.value
  })
);

const quoteAudit = computed(() => {
  const q = HEME_QUOTE_BENCHMARKS.find((x) => x.code === selectedQuoteCode.value) || HEME_QUOTE_BENCHMARKS[0];
  const markupPct = (((billedUsd.value - q.medicareAsp) / q.medicareAsp) * 100).toFixed(1);
  const savings = Math.max(0, Math.round(billedUsd.value - q.medicareAsp * 1.25));
  return { ...q, markupPct, savings };
});
</script>

<template>
  <section style="display: flex; flex-direction: column; gap: 1rem;">
    <div class="hemato-glass-deck" style="padding: 1rem;">
      <h2 style="font-size: 1.05rem; font-weight: 700; margin-bottom: 0.25rem;">
        Module 5: Acoustic Vascular Bruit / AV-Fistula Thrill, WBC ANC Shield &amp; J-Code Quote Auditor
      </h2>
      <p style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 0.85rem;">
        Reynolds Turbulence &amp; Bernoulli &Delta;P, Absolute Neutrophil Count (ANC), and Hospital IV Iron / Ablation Markup Auditor
      </p>

      <div style="display: flex; flex-wrap: wrap; gap: 0.45rem; margin-bottom: 0.9rem;">
        <button
          v-for="p in VASCULAR_ACOUSTIC_PRESETS"
          :key="p.id"
          class="hemato-btn"
          :style="{ borderColor: selectedPreset === p.id ? '#10b981' : 'var(--border-subtle)', background: selectedPreset === p.id ? 'rgba(16,185,129,0.18)' : '' }"
          @click="applyPreset(p.id)"
        >
          {{ p.label.split('(')[0].trim() }}
        </button>
      </div>

      <div class="hemato-grid-2">
        <div class="hemato-refractive-card" style="display: flex; flex-direction: column; gap: 0.65rem;">
          <div style="font-weight: 700; font-size: 0.9rem;">Reynolds Turbulence &amp; Bernoulli &Delta;P</div>
          <div class="hemato-grid-3">
            <label style="font-size: 0.74rem;">Peak Velocity (m/s)
              <input type="number" step="0.1" v-model.number="vPeakMs" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">Lumen (mm)
              <input type="number" step="0.2" v-model.number="lumenMm" class="hemato-input" />
            </label>
            <div>
              <div style="font-size: 0.7rem; color: var(--text-muted);">Reynolds (Re)</div>
              <div style="font-size: 1.2rem; font-weight: 800;" :style="{ color: hemo.color }">{{ hemo.reynolds }}</div>
            </div>
          </div>
          <div style="font-size: 0.8rem;">
            <strong>Bernoulli &Delta;P:</strong> {{ hemo.deltaPMmHg }} mmHg • <strong>Womersley &alpha;:</strong> {{ hemo.womersley }}<br />
            <strong :style="{ color: hemo.color }">{{ hemo.status }}</strong>
          </div>

          <hr style="border: none; border-top: 1px solid var(--border-subtle); margin: 0.25rem 0;" />

          <div style="font-weight: 700; font-size: 0.9rem;">WBC ANC Neutropenia Shield &amp; NLR</div>
          <div class="hemato-grid-3">
            <label style="font-size: 0.74rem;">WBC (/µL)
              <input type="number" v-model.number="wbcPerUl" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">Segs + Bands (%)
              <input type="number" v-model.number="segsPct" class="hemato-input" />
            </label>
            <div>
              <div style="font-size: 0.7rem; color: var(--text-muted);">ANC / NLR</div>
              <div style="font-weight: 700;" :style="{ color: ancData.color }">{{ ancData.anc }} / {{ ancData.nlr }}</div>
            </div>
          </div>
        </div>

        <div class="hemato-refractive-card" style="display: flex; flex-direction: column; gap: 0.65rem;">
          <div style="font-weight: 700; font-size: 0.9rem;">Hematology &amp; IV Iron (J-Code) Quote Auditor</div>
          <label style="font-size: 0.74rem;">Procedure / Infusion
            <select :value="selectedQuoteCode" @change="selectQuote($event.target.value)" class="hemato-select">
              <option v-for="q in HEME_QUOTE_BENCHMARKS" :key="q.code" :value="q.code">{{ q.name }}</option>
            </select>
          </label>
          <label style="font-size: 0.74rem;">Hospital Billed Amount (USD)
            <input type="number" v-model.number="billedUsd" class="hemato-input" />
          </label>
          <div style="padding: 0.65rem; border-radius: 10px; background: rgba(244,63,94,0.14); border: 1px solid rgba(244,63,94,0.35); font-size: 0.8rem;">
            <div><strong>Medicare ASP Benchmark:</strong> ${{ quoteAudit.medicareAsp }}</div>
            <div><strong>Detected Markup:</strong> <span style="color: #fda4af; font-weight: 800;">+{{ quoteAudit.markupPct }}%</span></div>
            <div><strong>Estimated Fair-Price Savings:</strong> <span style="color: #34d399; font-weight: 800;">${{ quoteAudit.savings.toLocaleString() }}</span></div>
            <div style="margin-top: 0.35rem; font-size: 0.74rem; color: var(--text-muted);">
              <strong>Alternative:</strong> {{ quoteAudit.alt }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
