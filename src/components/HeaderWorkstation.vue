<script setup>
defineProps({
  theme: String,
  rbacRole: String,
  layoutMode: String,
  activeModule: Number
});

defineEmits([
  'update:theme',
  'update:rbacRole',
  'update:layoutMode',
  'openHardware',
  'openAdmin',
  'openApk',
  'exportReport'
]);
</script>

<template>
  <header class="hemato-glass-deck no-print" style="padding: 0.75rem 1.15rem; margin-bottom: 1rem; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem;">
    <div style="display: flex; align-items: center; gap: 0.75rem;">
      <img src="/favicon.svg" alt="HEMATO-SPECTRA" style="width: 34px; height: 34px; border-radius: 8px;" />
      <div>
        <div style="font-weight: 800; font-size: 1.05rem; letter-spacing: 0.04em; display: flex; align-items: center; gap: 0.45rem;">
          HEMATO-SPECTRA
          <span class="metric-pill" style="background: rgba(244, 63, 94, 0.2); color: #fda4af; border: 1px solid rgba(244, 63, 94, 0.4);">v32.0</span>
        </div>
        <div style="font-size: 0.72rem; color: var(--text-muted);">
          Biophotonic Hb • Hepcidin Q48H • Venous vPPG • Warfarin RK4 • J-Code Auditor
        </div>
      </div>
    </div>

    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem;">
      <select
        :value="layoutMode"
        @change="$emit('update:layoutMode', $event.target.value)"
        class="hemato-select"
        style="width: auto; font-size: 0.78rem;"
        aria-label="Layout Mode"
      >
        <option value="desktop">Desktop Workstation</option>
        <option value="mobile">Mobile APK Frame Preview</option>
      </select>

      <select
        :value="theme"
        @change="$emit('update:theme', $event.target.value)"
        class="hemato-select"
        style="width: auto; font-size: 0.78rem;"
        aria-label="Theme"
      >
        <option value="obsidian">Obsidian Hematology Lab</option>
        <option value="daylight">Daylight Clinical Frost</option>
        <option value="darkroom640">640 nm Transillumination</option>
        <option value="ecoglass">Eco-Glass Low-GPU</option>
      </select>

      <select
        :value="rbacRole"
        @change="$emit('update:rbacRole', $event.target.value)"
        class="hemato-select"
        style="width: auto; font-size: 0.78rem;"
        aria-label="RBAC Role"
      >
        <option value="patient">Patient &amp; Anemia/Vein Tracker</option>
        <option value="specialist">Hematologist / Vascular MD</option>
        <option value="admin">Systems Architect (Admin)</option>
      </select>

      <button class="hemato-btn" @click="$emit('openHardware')" title="Hardware & OS Sensor Gatekeeper">
        Sensors
      </button>

      <button v-if="rbacRole === 'admin'" class="hemato-btn hemato-btn-cyan" @click="$emit('openAdmin')">
        Polyglot Inspector
      </button>

      <button class="hemato-btn" @click="$emit('exportReport')">
        Export Report
      </button>

      <button class="hemato-btn hemato-btn-primary" @click="$emit('openApk')">
        Get .APK
      </button>
    </div>
  </header>
</template>
