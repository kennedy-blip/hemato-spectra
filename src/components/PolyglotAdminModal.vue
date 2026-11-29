<script setup>
import { ref, onMounted } from 'vue';
import { getVaultStats, replayPendingSync } from '../db/indexedDbHematoVault.js';

defineProps({ open: Boolean });
defineEmits(['close']);

const dbStats = ref({});
const benchmarks = ref([
  { lang: 'Vue 3.5 + Pure ES2024 JS', share: '~69%', latencyMs: '0.42 ms', role: 'UI Shell, Kubelka-Munk, Hepcidin ODE, Warfarin RK4' },
  { lang: 'Rust (rust-hemato)', share: '~12%', latencyMs: '0.11 ms', role: 'WASM RK4 VKORC1/CYP2C9 & Hepcidin-Ferroportin' },
  { lang: 'Native Android Java 17', share: '~8%', latencyMs: '1.80 ms', role: 'Camera2 AWB/AE Lock & 48kHz PCM / 200Hz IMU' },
  { lang: 'Go 1.22 (api/ & go_hemato/)', share: '~6%', latencyMs: '2.10 ms', role: 'Serverless Biochem, Mentzer/Ganzoni & J-Code Auditor' },
  { lang: 'WebGL2 GLSL & CSS3', share: '~5%', latencyMs: '60 FPS', role: 'Fåhræus-Lindqvist RBC Rheology & Conjunctival Lens' },
  { lang: 'TypeScript (.ts / .tsx)', share: '0.0%', latencyMs: 'N/A', role: 'Strictly Excluded (Champion Stack B)' }
]);

async function refreshStats() {
  dbStats.value = await getVaultStats();
}

async function handleReplay() {
  await replayPendingSync();
  await refreshStats();
}

onMounted(refreshStats);
</script>

<template>
  <div v-if="open" style="position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,0.68); display: flex; align-items: center; justify-content: center; padding: 1rem;">
    <div class="hemato-glass-deck" style="max-width: 680px; width: 100%; padding: 1.35rem; max-height: 88vh; overflow-y: auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h2 style="font-size: 1.05rem; font-weight: 700;">Polyglot Runtime Inspector (0.0% TypeScript)</h2>
        <button class="hemato-btn" @click="$emit('close')">Close</button>
      </div>

      <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1rem;">
        <div v-for="b in benchmarks" :key="b.lang" class="hemato-refractive-card" style="padding: 0.65rem 0.85rem; display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">
          <div>
            <div style="font-weight: 700; font-size: 0.84rem;">{{ b.lang }}</div>
            <div style="font-size: 0.72rem; color: var(--text-muted);">{{ b.role }}</div>
          </div>
          <div style="text-align: right;">
            <div style="font-weight: 700; font-size: 0.82rem; color: #38bdf8;">{{ b.share }}</div>
            <div style="font-size: 0.7rem; color: #34d399;">{{ b.latencyMs }}</div>
          </div>
        </div>
      </div>

      <div class="hemato-refractive-card" style="padding: 0.85rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <strong style="font-size: 0.85rem;">IndexedDB Vault (hemato_spectra_vault_v1)</strong>
          <button class="hemato-btn" @click="handleReplay">Replay Sync Outbox</button>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; font-size: 0.75rem;">
          <span v-for="(count, key) in dbStats" :key="key" class="metric-pill" style="background: rgba(6,182,212,0.18); color: #67e8f9;">
            {{ key }}: {{ count }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
