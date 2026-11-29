<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import {
  CONJUNCTIVAL_SPECIMENS,
  estimateKubelkaMunkHb,
  classifyWhoAnemia,
  computeCbcAndDiscriminants
} from '../../engines/conjunctivalHemoglobinCbcEngine.js';
import { saveHematoRecord, STORES } from '../../db/indexedDbHematoVault.js';
import lensShaderSrc from '../../shaders/conjunctiva_vein_hemoglobin_lens.glsl?raw';

const props = defineProps({ rbacRole: String });
const emit = defineEmits(['updateHb']);

const selectedSpecimen = ref(CONJUNCTIVAL_SPECIMENS[0].id);
const rGreen545 = ref(CONJUNCTIVAL_SPECIMENS[0].rGreen545);
const rRed630 = ref(CONJUNCTIVAL_SPECIMENS[0].rRed630);
const aLab = ref(CONJUNCTIVAL_SPECIMENS[0].aLab);
const lLab = ref(CONJUNCTIVAL_SPECIMENS[0].lLab);
const hctPct = ref(CONJUNCTIVAL_SPECIMENS[0].hct);
const rbcMillion = ref(CONJUNCTIVAL_SPECIMENS[0].rbc);
const rdwPct = ref(CONJUNCTIVAL_SPECIMENS[0].rdw);
const reticPct = ref(CONJUNCTIVAL_SPECIMENS[0].reticPct);
const sex = ref(CONJUNCTIVAL_SPECIMENS[0].sex);
const alpha1 = ref(4.85);
const savedMsg = ref('');

const canvasRef = ref(null);
let gl = null;
let program = null;
let rafId = null;

function applySpecimen(id) {
  selectedSpecimen.value = id;
  const sp = CONJUNCTIVAL_SPECIMENS.find((s) => s.id === id);
  if (!sp) return;
  rGreen545.value = sp.rGreen545;
  rRed630.value = sp.rRed630;
  aLab.value = sp.aLab;
  lLab.value = sp.lLab;
  hctPct.value = sp.hct;
  rbcMillion.value = sp.rbc;
  rdwPct.value = sp.rdw;
  reticPct.value = sp.reticPct;
  sex.value = sp.sex;
}

const kmResult = computed(() =>
  estimateKubelkaMunkHb({
    rGreen545: rGreen545.value,
    rRed630: rRed630.value,
    aLab: aLab.value,
    lLab: lLab.value,
    alpha1: alpha1.value
  })
);

watch(
  () => kmResult.value.hbGdL,
  (val) => emit('updateHb', val),
  { immediate: true }
);

const whoClass = computed(() => classifyWhoAnemia(kmResult.value.hbGdL, sex.value));
const cbc = computed(() =>
  computeCbcAndDiscriminants({
    hbGdL: kmResult.value.hbGdL,
    hctPct: hctPct.value,
    rbcMillion: rbcMillion.value,
    rdwPct: rdwPct.value,
    reticPct: reticPct.value
  })
);

async function saveToVault() {
  const res = await saveHematoRecord(STORES.HEMOGLOBIN_CBC, {
    hbGdL: kmResult.value.hbGdL,
    eiKm: kmResult.value.eiKm,
    mcv: cbc.value.mcv,
    mentzer: cbc.value.mentzer,
    rpi: cbc.value.rpi,
    differential: cbc.value.differential
  });
  savedMsg.value = res.ok ? 'Saved to IndexedDB Vault' : 'Save failed';
  setTimeout(() => (savedMsg.value = ''), 2500);
}

onMounted(() => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  gl = canvas.getContext('webgl2');
  if (!gl) return;

  const vsSrc = `#version 300 es
  in vec2 a_pos;
  void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };

  program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, lensShaderSrc));
  gl.linkProgram(program);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const render = (t) => {
    if (!gl || !program) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(program);
    gl.uniform1f(gl.getUniformLocation(program, 'u_time'), t * 0.001);
    gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), canvas.width, canvas.height);
    gl.uniform1f(gl.getUniformLocation(program, 'u_rGreen545'), rGreen545.value);
    gl.uniform1f(gl.getUniformLocation(program, 'u_rRed630'), rRed630.value);
    gl.uniform1f(gl.getUniformLocation(program, 'u_hbGdL'), kmResult.value.hbGdL);
    gl.uniform1f(gl.getUniformLocation(program, 'u_mode'), 0.0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    rafId = requestAnimationFrame(render);
  };
  rafId = requestAnimationFrame(render);
});

onUnmounted(() => {
  if (rafId) cancelAnimationFrame(rafId);
});
</script>

<template>
  <section style="display: flex; flex-direction: column; gap: 1rem;">
    <div class="hemato-glass-deck" style="padding: 1rem;">
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 0.85rem;">
        <div>
          <h2 style="font-size: 1.05rem; font-weight: 700;">Module 1: Conjunctival &amp; Nailbed Kubelka-Munk Hb Spectrometer + CBC Mentzer/RPI</h2>
          <p style="font-size: 0.78rem; color: var(--text-muted);">Melanin-independent 545 nm Q-band vs. 630 nm reflectance + Thalassemia vs. IDA discriminators</p>
        </div>
        <button class="hemato-btn hemato-btn-cyan" @click="saveToVault">
          {{ savedMsg || 'Save Scan to Vault' }}
        </button>
      </div>

      <div style="display: flex; flex-wrap: wrap; gap: 0.45rem; margin-bottom: 0.9rem;">
        <button
          v-for="sp in CONJUNCTIVAL_SPECIMENS"
          :key="sp.id"
          class="hemato-btn"
          :style="{ borderColor: selectedSpecimen === sp.id ? '#f43f5e' : 'var(--border-subtle)', background: selectedSpecimen === sp.id ? 'rgba(244,63,94,0.18)' : '' }"
          @click="applySpecimen(sp.id)"
        >
          {{ sp.label.split('(')[0].trim() }}
        </button>
      </div>

      <div class="hemato-grid-2">
        <div class="hemato-refractive-card" style="display: flex; flex-direction: column; gap: 0.75rem;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-weight: 700; font-size: 0.9rem;">WebGL2 Conjunctival Optical ROI</span>
            <span class="metric-pill" :style="{ background: whoClass.color + '28', color: whoClass.color }">
              {{ whoClass.tier }}
            </span>
          </div>
          <canvas ref="canvasRef" width="380" height="190" style="width: 100%; height: 170px; border-radius: 12px; border: 1px solid var(--border-subtle);"></canvas>
          <div class="hemato-grid-3">
            <div>
              <div style="font-size: 0.7rem; color: var(--text-muted);">Estimated Hb</div>
              <div style="font-size: 1.35rem; font-weight: 800; color: #f43f5e;">{{ kmResult.hbGdL }} g/dL</div>
            </div>
            <div>
              <div style="font-size: 0.7rem; color: var(--text-muted);">Kubelka-Munk EI</div>
              <div style="font-size: 1.15rem; font-weight: 700;">{{ kmResult.eiKm }}</div>
            </div>
            <div>
              <div style="font-size: 0.7rem; color: var(--text-muted);">F(545nm) / F(630nm)</div>
              <div style="font-size: 0.95rem; font-weight: 600;">{{ kmResult.fGreen }} / {{ kmResult.fRed }}</div>
            </div>
          </div>
          <div style="font-size: 0.76rem; color: var(--text-muted);">{{ whoClass.detail }}</div>
        </div>

        <div class="hemato-refractive-card" style="display: flex; flex-direction: column; gap: 0.65rem;">
          <div style="font-weight: 700; font-size: 0.9rem;">Wintrobe Indices, Mentzer &amp; Reticulocyte Production Index (RPI)</div>
          <div class="hemato-grid-3">
            <label style="font-size: 0.74rem;">Hematocrit (%)
              <input type="number" step="0.5" v-model.number="hctPct" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">RBC (M/µL)
              <input type="number" step="0.05" v-model.number="rbcMillion" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">RDW (%)
              <input type="number" step="0.1" v-model.number="rdwPct" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">Reticulocyte (%)
              <input type="number" step="0.1" v-model.number="reticPct" class="hemato-input" />
            </label>
            <label style="font-size: 0.74rem;">WHO Sex
              <select v-model="sex" class="hemato-select">
                <option value="female">Female (&ge; 12.0)</option>
                <option value="male">Male (&ge; 13.0)</option>
                <option value="pregnancy">Pregnancy (&ge; 11.0)</option>
              </select>
            </label>
            <label v-if="rbacRole !== 'patient'" style="font-size: 0.74rem;">KM &alpha;1 Gain (Pro)
              <input type="number" step="0.05" v-model.number="alpha1" class="hemato-input" />
            </label>
          </div>

          <div class="hemato-grid-3" style="margin-top: 0.25rem;">
            <div>
              <div style="font-size: 0.7rem; color: var(--text-muted);">MCV / MCH / MCHC</div>
              <div style="font-weight: 700; font-size: 0.92rem;">{{ cbc.mcv }} fL / {{ cbc.mch }} pg / {{ cbc.mchc }}</div>
            </div>
            <div>
              <div style="font-size: 0.7rem; color: var(--text-muted);">Mentzer (MCV/RBC)</div>
              <div style="font-weight: 700; font-size: 0.92rem;" :style="{ color: cbc.mentzer < 13 ? '#38bdf8' : '#f59e0b' }">
                {{ cbc.mentzer }} ({{ cbc.mentzer < 13 ? 'Thal Trait' : 'IDA' }})
              </div>
            </div>
            <div>
              <div style="font-size: 0.7rem; color: var(--text-muted);">Green &amp; King / RPI</div>
              <div style="font-weight: 700; font-size: 0.92rem;">{{ cbc.greenKing }} / RPI {{ cbc.rpi }}</div>
            </div>
          </div>

          <div style="padding: 0.55rem 0.75rem; border-radius: 10px; background: rgba(6,182,212,0.12); border: 1px solid rgba(6,182,212,0.3); font-size: 0.78rem;">
            <strong>Differential:</strong> {{ cbc.differential }}<br />
            <strong>Marrow Response:</strong> {{ cbc.marrowResponse }} (ARC: {{ cbc.arc.toLocaleString() }}/µL)
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
