<script setup>
import { ref, onMounted } from 'vue';

defineProps({ open: Boolean });
defineEmits(['close']);

const sensors = ref([
  { id: 'camera', name: 'Biophotonic Camera & Calibrated D65 Torch', api: 'getUserMedia + torch', status: 'SIMULATOR ACTIVE' },
  { id: 'imu', name: '3-Axis IMU Accelerometer (200 Hz Calf-Pump)', api: 'DeviceMotionEvent / SensorManager', status: 'SIMULATOR ACTIVE' },
  { id: 'mic', name: 'Unprocessed Bio-Acoustic Mic (48 kHz PCM)', api: 'echoCancellation: false', status: 'SIMULATOR ACTIVE' },
  { id: 'haptics', name: 'Tactile Haptics', api: 'navigator.vibrate', status: typeof navigator !== 'undefined' && 'vibrate' in navigator ? 'ACTIVE' : 'RESTRICTED' },
  { id: 'storage', name: 'Persistent IndexedDB Vault', api: 'navigator.storage.persist()', status: 'ACTIVE' }
]);

onMounted(async () => {
  if (typeof navigator !== 'undefined' && navigator.mediaDevices?.enumerateDevices) {
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      if (devs.some((d) => d.kind === 'videoinput')) {
        sensors.value[0].status = 'READY (HARDWARE DETECTED)';
      }
      if (devs.some((d) => d.kind === 'audioinput')) {
        sensors.value[2].status = 'READY (HARDWARE DETECTED)';
      }
    } catch {
      // keep simulator active
    }
  }
});
</script>

<template>
  <div v-if="open" style="position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,0.65); display: flex; align-items: center; justify-content: center; padding: 1rem;">
    <div class="hemato-glass-deck" style="max-width: 560px; width: 100%; padding: 1.35rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h2 style="font-size: 1.05rem; font-weight: 700;">Hardware &amp; OS Sensor Permission Gatekeeper</h2>
        <button class="hemato-btn" @click="$emit('close')">Close</button>
      </div>
      <div style="display: flex; flex-direction: column; gap: 0.65rem;">
        <div v-for="s in sensors" :key="s.id" class="hemato-refractive-card" style="padding: 0.75rem; display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">
          <div>
            <div style="font-weight: 600; font-size: 0.85rem;">{{ s.name }}</div>
            <div style="font-size: 0.72rem; color: var(--text-muted);">{{ s.api }}</div>
          </div>
          <span class="metric-pill" :style="{ background: s.status.includes('ACTIVE') || s.status.includes('READY') ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)', color: s.status.includes('ACTIVE') || s.status.includes('READY') ? '#34d399' : '#fbbf24' }">
            {{ s.status }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
