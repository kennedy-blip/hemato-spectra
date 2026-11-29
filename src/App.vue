<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import HeaderWorkstation from './components/HeaderWorkstation.vue';
import MobileApkFrame from './components/MobileApkFrame.vue';
import GooeyNavDock from './components/GooeyNavDock.vue';
import HardwareGatekeeperModal from './components/HardwareGatekeeperModal.vue';
import PolyglotAdminModal from './components/PolyglotAdminModal.vue';
import ApkDownloadModal from './components/ApkDownloadModal.vue';

import ConjunctivalHemoglobinCbcLab from './components/modules/ConjunctivalHemoglobinCbcLab.vue';
import HepcidinIronKineticsLab from './components/modules/HepcidinIronKineticsLab.vue';
import VenousRefluxDvtLab from './components/modules/VenousRefluxDvtLab.vue';
import CoagulationInrDoacLab from './components/modules/CoagulationInrDoacLab.vue';
import VascularBruitHemeAuditor from './components/modules/VascularBruitHemeAuditor.vue';

import underlayShaderSrc from './shaders/hemato_rheology_underlay.glsl?raw';

const theme = ref('obsidian');
const rbacRole = ref('patient');
const layoutMode = ref('desktop');
const activeModule = ref(0);

const showHardwareModal = ref(false);
const showAdminModal = ref(false);
const showApkModal = ref(false);

const liveHbGdL = ref(14.6);
const liveInr = ref(2.4);
const liveT90Sec = ref(34.2);
const pointer = ref([0.5, 0.5]);

const anyModalOpen = computed(() => showHardwareModal.value || showAdminModal.value || showApkModal.value);

watch(
  theme,
  (t) => {
    document.documentElement.setAttribute('data-theme', t);
  },
  { immediate: true }
);

function handlePointerMove(e) {
  const x = e.clientX / Math.max(1, window.innerWidth);
  const y = e.clientY / Math.max(1, window.innerHeight);
  pointer.value = [x, y];
  const angle = Math.round(Math.atan2(y - 0.5, x - 0.5) * (180 / Math.PI) + 180);
  document.documentElement.style.setProperty('--pointer-angle', `${angle}deg`);
}

function exportClinicalReport() {
  const report = {
    application: 'HEMATO-SPECTRA v32.0.0',
    generatedAt: new Date().toISOString(),
    liveBiophotonicHbGdL: liveHbGdL.value,
    liveWarfarinInr: liveInr.value,
    liveVenousRefillT90Sec: liveT90Sec.value
  };
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hemato-spectra-report-${Date.now()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

const bgCanvas = ref(null);
let rafId = null;

onMounted(() => {
  window.addEventListener('pointermove', handlePointerMove);
  const canvas = bgCanvas.value;
  if (!canvas) return;
  const gl = canvas.getContext('webgl2');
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
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, underlayShaderSrc));
  gl.linkProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const render = (t) => {
    if (theme.value !== 'ecoglass') {
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.uniform1f(gl.getUniformLocation(prog, 'u_time'), t * 0.001);
      gl.uniform2f(gl.getUniformLocation(prog, 'u_resolution'), canvas.width, canvas.height);
      gl.uniform1f(gl.getUniformLocation(prog, 'u_hemoglobinGdL'), liveHbGdL.value);
      gl.uniform1f(gl.getUniformLocation(prog, 'u_inrCoagState'), liveInr.value);
      gl.uniform1f(gl.getUniformLocation(prog, 'u_venousRefillSec'), liveT90Sec.value);
      gl.uniform2f(gl.getUniformLocation(prog, 'u_pointer'), pointer.value[0], pointer.value[1]);
      gl.uniform2f(gl.getUniformLocation(prog, 'u_gyroTilt'), 0.0, 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    rafId = requestAnimationFrame(render);
  };
  rafId = requestAnimationFrame(render);
});

onUnmounted(() => {
  window.removeEventListener('pointermove', handlePointerMove);
  if (rafId) cancelAnimationFrame(rafId);
});
</script>

<template>
  <canvas
    ref="bgCanvas"
    class="no-print"
    style="position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: -2; pointer-events: none;"
  ></canvas>

  <svg class="no-print" style="position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: -1; pointer-events: none; opacity: 0.035;">
    <filter id="hemato-film-grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.80" numOctaves="3" stitchTiles="stitch" />
    </filter>
    <rect width="100%" height="100%" filter="url(#hemato-film-grain)" />
  </svg>

  <main
    :class="{ 'depth-pushed': anyModalOpen }"
    style="max-width: 1360px; margin: 0 auto; padding: 1rem; transition: transform 0.35s ease, filter 0.35s ease;"
  >
    <HeaderWorkstation
      v-model:theme="theme"
      v-model:rbacRole="rbacRole"
      v-model:layoutMode="layoutMode"
      :activeModule="activeModule"
      @openHardware="showHardwareModal = true"
      @openAdmin="showAdminModal = true"
      @openApk="showApkModal = true"
      @exportReport="exportClinicalReport"
    />

    <MobileApkFrame :enabled="layoutMode === 'mobile'">
      <GooeyNavDock :activeModule="activeModule" @select="activeModule = $event" />

      <ConjunctivalHemoglobinCbcLab
        v-show="activeModule === 0"
        :rbacRole="rbacRole"
        @updateHb="liveHbGdL = $event"
      />
      <HepcidinIronKineticsLab v-show="activeModule === 1" />
      <VenousRefluxDvtLab v-show="activeModule === 2" @updateT90="liveT90Sec = $event" />
      <CoagulationInrDoacLab v-show="activeModule === 3" @updateInr="liveInr = $event" />
      <VascularBruitHemeAuditor v-show="activeModule === 4" />
    </MobileApkFrame>
  </main>

  <HardwareGatekeeperModal :open="showHardwareModal" @close="showHardwareModal = false" />
  <PolyglotAdminModal :open="showAdminModal" @close="showAdminModal = false" />
  <ApkDownloadModal :open="showApkModal" @close="showApkModal = false" />
</template>
